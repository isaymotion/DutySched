/* DutySched - app shell: router, menu, search, theme, text size, language, backup, What's new.
   Plain ES5 in one IIFE, no build step. To add a screen: add one entry to VIEWS and one to NAV
   (see "APP VIEWS" below). Patterns come from the isaymotion Companion apps (Stahl / DSMVapp),
   MSEtrainer and sheatrainer. */
(function () {
  'use strict';

  /* ===== Storage (try/catch so the app works with storage blocked) ===== */
  var PREFIX = 'duty:v1:';
  var store = {
    get: function (k, d) {
      try { var v = localStorage.getItem(PREFIX + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; }
    },
    set: function (k, v) {
      try { localStorage.setItem(PREFIX + k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ }
      if (typeof touched === 'function') touched(k);   // cloud sync, below
    },
    del: function (k) { try { localStorage.removeItem(PREFIX + k); } catch (e) {} }
  };

  /* ===== Key migration (for restyled apps whose storage PREFIX changed, so saved progress survives).
     map = { 'old:prefix:': 'sub-prefix' | function (rest, oldKey) { return 'new-suffix'; } }.
     Every localStorage key starting with an old prefix is copied under PREFIX, then the old key is removed.
     A string value is put in front of the rest of the key ('' just swaps the prefix); a function returns the new
     suffix (a falsy result skips that key). An existing key under PREFIX is never overwritten. ===== */
  function migrateKeys(map) {
    try {
      if (!map || typeof map !== 'object') return;
      var keys = [], i;
      for (i = 0; i < localStorage.length; i++) { var k0 = localStorage.key(i); if (k0) keys.push(k0); }
      Object.keys(map).forEach(function (oldP) {
        if (!oldP) return;
        var to = map[oldP], growing = PREFIX.indexOf(oldP) === 0;   // new prefix extends the old one: do not re-migrate
        keys.forEach(function (k) {
          if (k.indexOf(oldP) !== 0) return;
          if (growing && k.indexOf(PREFIX) === 0) return;
          var rest = k.slice(oldP.length), suffix = typeof to === 'function' ? to(rest, k) : (typeof to === 'string' ? to + rest : null);
          if (typeof suffix !== 'string' || !suffix) return;
          var nk = PREFIX + suffix;
          if (nk === k) return;
          try {
            if (localStorage.getItem(nk) == null) localStorage.setItem(nk, localStorage.getItem(k));
            localStorage.removeItem(k);
          } catch (e) { /* leave the old key in place */ }
        });
      });
    } catch (e) { /* storage unavailable */ }
  }
  if (window.MIGRATE_KEYS) migrateKeys(window.MIGRATE_KEYS);

  var META = window.APP_META || {};
  var CHANGELOG = window.APP_CHANGELOG || [];
  var ATTRIBUTION = META.attribution || '';
  var APP_NAME = META.name || document.title;
  var APP_LINKS = window.APP_LINKS || [];

  /* ===== Language: 'en' (default) or 'tl' (Tagalog). Shell UI strings live in data/strings.js. ===== */
  var STRINGS = window.STRINGS || {};
  var lang = store.get('lang', 'en') === 'tl' ? 'tl' : 'en';
  function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function t(key) {
    var s = STRINGS[lang] && has(STRINGS[lang], key) ? STRINGS[lang][key] : null;
    if (typeof s !== 'string' || !s) s = STRINGS.en && has(STRINGS.en, key) ? STRINGS.en[key] : null;
    return typeof s === 'string' && s ? s : key;
  }
  function tf(key, vars) { return t(key).replace(/\{(\w+)\}/g, function (m, k) { return vars && has(vars, k) ? String(vars[k]) : m; }); }
  function rich(s) { return esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\[\[(.+?)\]\]/g, '<kbd>$1</kbd>'); }   // **bold** and [[key]] in strings
  function locale() { return lang === 'tl' ? 'fil' : undefined; }

  /* ===== Helpers ===== */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function escRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function pad2(n) { return String(n).padStart(2, '0'); }
  function fmtDate(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso));
    if (!m) return String(iso);
    return new Date(+m[1], +m[2] - 1, +m[3]).toLocaleDateString(locale(), { month: 'long', day: 'numeric', year: 'numeric' });
  }

  var main = document.getElementById('main');
  var sidenav = document.getElementById('sidenav');
  var backdrop = document.getElementById('nav-backdrop');
  var menuBtn = document.getElementById('menu-btn');
  var tabMenu = document.getElementById('tab-menu');
  var qInput = document.getElementById('q');
  var suggestBox = document.getElementById('suggest');

  /* ===== Icons (inline SVG, 24x24, stroke = currentColor). NAV items refer to these by key. ===== */
  var ICONS = {
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.4a2.5 2.5 0 1 1 3.6 2.3c-.8.4-1.2.9-1.2 1.8M12 16.8v.2"/>',
    home: '<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',
    news: '<path d="M6 3h9l4 4v14H6zM14 3v5h5M9 12h6M9 16h6"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
    star: '<path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.5 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"/>',
    book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19V5M8 7h7"/>',
    list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.2a6.5 6.5 0 0 1 3.5 5.8"/>',
    calendar: '<rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M8 3v4M16 3v4M3.5 10h17"/>',
    external: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
    flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
    cloud: '<path d="M7 18.5a4.5 4.5 0 0 1-.7-8.95A6 6 0 0 1 17.8 9a4.75 4.75 0 0 1-.3 9.5z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>'
  };
  function icon(name, cls) {
    return '<svg class="' + (cls || 'nav-ico') + '" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + (ICONS[name] || ICONS.star) + '</svg>';
  }

  /* ===== NAV: one entry per screen. Builds the sidenav (grouped by `group`) and the home tiles.
     {label, href, icon, group}  Optional: tile:false (keep off the home grid), badge:'news' (unseen What's new count),
     tkey:'nav.x' (label comes from data/strings.js). The "Other apps" group is added after these from window.APP_LINKS. ===== */
  var NAV = [
    { label: 'Home', tkey: 'nav.home', href: '#/', icon: 'home', group: 'Start', tile: false },
    { label: 'Month', tkey: 'nav.month', href: '#/month', icon: 'calendar', group: 'Screens', blurb: 'nav.monthBlurb' },
    { label: 'Roster', tkey: 'nav.roster', href: '#/roster', icon: 'users', group: 'Screens', blurb: 'nav.rosterBlurb', match: ['resident'] },
    { label: 'Holidays', tkey: 'nav.holidays', href: '#/holidays', icon: 'flag', group: 'Screens', blurb: 'nav.holidaysBlurb' },
    { label: 'Posts and rules', tkey: 'nav.rules', href: '#/rules', icon: 'list', group: 'Screens', blurb: 'nav.rulesBlurb' },
    { label: 'Cloud sync', tkey: 'nav.sync', href: '#/sync', icon: 'cloud', group: 'Screens', blurb: 'nav.syncBlurb' },
    { label: 'How to Use', href: '#/how-to-use', icon: 'help', group: 'App', tile: false },
    { label: 'What’s new', tkey: 'nav.whatsNew', href: '#/whats-new', icon: 'news', group: 'App', tile: false, badge: 'news' },
    { label: 'About', tkey: 'nav.about', href: '#/about', icon: 'info', group: 'App', tile: false },
    { label: 'Batch Tickler', tkey: 'nav.tickler', href: window.TICKLER_URL || 'https://isaymotion.github.io/tickler/', icon: 'external', group: 'App', tile: false, external: true }
  ];
  var NAV_GROUPS = { Start: 'nav.start', Screens: 'nav.screens', App: 'nav.app' };   // group name -> strings key
  function navLabel(n) { return n.tkey ? t(n.tkey) : n.label; }

  /* ===== Search index: fill with {title, text, href, kind}. Rebuild it from your own data if you like.
     The shell's own entries (What's new, About) are added by shellIndex() so they follow the language. ===== */
  var SEARCH_INDEX = [
    /* { title: 'Example', text: 'Words people might search for.', href: '#/example', kind: 'Screen' } */
  ];
  function shellIndex() {
    return [
      { title: t('nav.whatsNew'), text: t('search.newsText'), href: '#/whats-new', kind: t('nav.app') },
      { title: t('nav.about'), text: t('search.aboutText'), href: '#/about', kind: t('nav.app') }
    ];
  }

  /* ===== Theme: auto (match device) / light / dark. No data-theme attribute = match device. ===== */
  var THEME_ICONS = {
    auto: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/></svg>',
    dark: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
    light: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'
  };
  var darkMQ = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  function getTheme() {
    var cur = store.get('theme', 'auto');
    return cur === 'light' || cur === 'dark' ? cur : 'auto';
  }
  function applyTheme(mode) {
    var root = document.documentElement;
    if (mode === 'light' || mode === 'dark') root.setAttribute('data-theme', mode); else root.removeAttribute('data-theme');
    var dark = mode === 'dark' || (mode !== 'light' && darkMQ && darkMQ.matches);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', dark ? '#160E20' : '#421C6E');
    var btn = document.getElementById('theme-btn');
    if (btn) {
      var label = tf('theme.label', { name: t('theme.' + mode) });
      btn.innerHTML = THEME_ICONS[mode];
      btn.setAttribute('aria-label', label);
      btn.setAttribute('title', label);
    }
    var opts = document.querySelectorAll('[data-theme-opt]');
    for (var i = 0; i < opts.length; i++) opts[i].setAttribute('aria-pressed', opts[i].getAttribute('data-theme-opt') === mode ? 'true' : 'false');
    var radios = document.querySelectorAll('input[name="theme"], input[name="panelTheme"]');   // the Theme segment on the About page and in the Display sheet
    for (var j = 0; j < radios.length; j++) radios[j].checked = radios[j].value === mode;
  }
  function setTheme(mode) {
    if (mode !== 'light' && mode !== 'dark') mode = 'auto';
    if (mode === 'auto') store.del('theme'); else store.set('theme', mode);
    applyTheme(mode);
  }
  applyTheme(getTheme());
  /* ===== Colour themes (js/skins.js, shared across the isaymotion apps) ===== */
  if (window.Skins) Skins.init({ get: function () { return store.get('skin', 'app'); }, set: function (v) { if (v === 'app') store.del('skin'); else store.set('skin', v); } });
  (function () {
    var btn = document.getElementById('theme-btn');
    if (btn) btn.addEventListener('click', function () {
      var cur = document.documentElement.getAttribute('data-theme') || 'auto';
      setTheme({ auto: 'light', light: 'dark', dark: 'auto' }[cur]);
    });
    function onDeviceChange() { applyTheme(document.documentElement.getAttribute('data-theme') || 'auto'); }
    if (darkMQ) { if (darkMQ.addEventListener) darkMQ.addEventListener('change', onDeviceChange); else if (darkMQ.addListener) darkMQ.addListener(onDeviceChange); }
  })();

  /* ===== Header height -> --top ===== */
  function headerH() { var t = document.querySelector('.topbar'); return t ? t.offsetHeight : 64; }
  function setTopVar() { document.documentElement.style.setProperty('--top', headerH() + 'px'); }
  window.addEventListener('resize', setTopVar);
  setTopVar();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(setTopVar);

  /* ===== Text size (Aa panel) ===== */
  var TEXT_SIZES = [['90', 'textsize.smaller'], ['100', 'textsize.default'], ['112.5', 'textsize.larger'], ['125', 'textsize.largest']];   // [value, strings key]
  function syncSizeRadios(v) {   // the text-size segment on the About page
    var radios = document.querySelectorAll('input[name="aboutTextSize"]');
    for (var i = 0; i < radios.length; i++) radios[i].checked = radios[i].value === v;
  }
  function applyTextSize(v) {
    var ok = TEXT_SIZES.some(function (z) { return z[0] === v; });
    document.documentElement.style.fontSize = ok && v !== '100' ? v + '%' : '';
    setTopVar();
  }
  (function () {
    var btn = document.getElementById('textSizeBtn');
    if (!btn) return;
    var panel = document.createElement('div');
    panel.className = 'text-size-panel'; panel.id = 'textSizePanel'; panel.hidden = true;
    panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', t('display.title'));
    document.body.appendChild(panel);
    function build() {
      var cur = String(store.get('textSize', '100'));
      panel.setAttribute('aria-label', t('display.title'));
      var th = document.documentElement.getAttribute('data-theme') || 'auto';
      panel.innerHTML = '<div class="sheet__grip" aria-hidden="true"></div><div class="sheet__head"><h2 class="sheet__title">' + esc(t('display.title')) + '</h2><button type="button" class="btn sheet__done" data-close-panel>' + esc(t('display.done')) + '</button></div>' +
        '<p class="text-size-panel__title">' + esc(t('textsize.title')) + '</p><div class="seg">' + TEXT_SIZES.map(function (z, i) {
        return '<label><input type="radio" name="textSize" value="' + z[0] + '"' + (cur === z[0] ? ' checked' : '') + '><span style="font-size:' + (0.82 + i * 0.1).toFixed(2) + 'rem">' + esc(t(z[1])) + '</span></label>';
      }).join('') + '</div>' +
        '<p class="text-size-panel__title">' + esc(t('theme.title')) + '</p><div class="seg">' + ['auto', 'light', 'dark'].map(function (m) {
          return '<label><input type="radio" name="panelTheme" value="' + m + '"' + (th === m ? ' checked' : '') + '><span>' + esc(t('theme.' + m)) + '</span></label>';
        }).join('') + '</div>' + (window.Skins ? Skins.pickerHTML(t('skin.title')) : '');
    }
    function open() { build(); panel.hidden = false; btn.setAttribute('aria-expanded', 'true'); var f = panel.querySelector('input:checked'); if (f) f.focus(); }
    function close() { if (panel.hidden) return; panel.hidden = true; btn.setAttribute('aria-expanded', 'false'); }
    btn.addEventListener('click', function (e) { e.stopPropagation(); if (panel.hidden) open(); else close(); });
    panel.addEventListener('click', function (e) { if (e.target.closest('[data-close-panel]')) { close(); btn.focus(); } });
    panel.addEventListener('change', function (e) { if (e.target.name === 'panelTheme') setTheme(e.target.value); });
    window.openDisplayPanel = function () { setTimeout(open, 0); };
    panel.addEventListener('change', function (e) {
      if (e.target.name === 'skin' && window.Skins) Skins.set(e.target.value);
      if (e.target.name === 'textSize') { store.set('textSize', e.target.value); applyTextSize(e.target.value); syncSizeRadios(e.target.value); }
    });
    document.addEventListener('click', function (e) { if (!panel.hidden && !panel.contains(e.target) && e.target !== btn && !btn.contains(e.target)) close(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden) { close(); btn.focus(); } });
    window.addEventListener('hashchange', close);
  })();

  /* ===== In-app back/forward buttons (index-stamped history) ===== */
  var HIST_KEY = PREFIX + 'hist';
  var hist = (function () { try { return JSON.parse(sessionStorage.getItem(HIST_KEY)) || { cur: 0, max: 0 }; } catch (e) { return { cur: 0, max: 0 }; } })();
  function saveHist() { try { sessionStorage.setItem(HIST_KEY, JSON.stringify(hist)); } catch (e) {} }
  function stamp(i) { try { history.replaceState({ spIdx: i }, ''); } catch (e) {} }
  function syncHist() {
    var st = history.state;
    if (st && typeof st.spIdx === 'number') {
      hist.cur = st.spIdx;
      if (hist.cur > hist.max) hist.max = hist.cur;
    } else {
      hist.cur = hist.cur + 1;     // a new page: anything that was ahead is discarded
      hist.max = hist.cur;
      stamp(hist.cur);
    }
    saveHist(); paintHist();
  }
  function paintHist() {
    var b = document.getElementById('nav-back'), f = document.getElementById('nav-fwd');
    if (b) b.disabled = hist.cur <= 0;
    if (f) f.disabled = hist.cur >= hist.max;
  }
  (function initHist() {
    var st = history.state;
    if (st && typeof st.spIdx === 'number') { hist.cur = st.spIdx; if (hist.max < hist.cur) hist.max = hist.cur; }
    else { hist = { cur: 0, max: 0 }; stamp(0); }
    saveHist(); paintHist();
    var b = document.getElementById('nav-back'), f = document.getElementById('nav-fwd');
    if (b) b.addEventListener('click', function () { if (!b.disabled) history.back(); });
    if (f) f.addEventListener('click', function () { if (!f.disabled) history.forward(); });
  })();

  /* Alt+Left / Alt+Right (ignores typing in fields and other modifiers) */
  document.addEventListener('keydown', function (e) {
    var tag = (e.target.tagName || '').toLowerCase();
    var typing = tag === 'input' || tag === 'textarea' || tag === 'select' || e.target.isContentEditable;
    if (e.altKey && !typing && !e.ctrlKey && !e.metaKey && !e.shiftKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
      e.preventDefault();
      if (e.key === 'ArrowLeft') history.back(); else history.forward();
    }
  });

  /* ===== Scroll restoration (only on back/forward, not on ordinary link clicks) ===== */
  var scrollMemo = {}, scrollKey = location.hash || '#/', fromHistory = false, scrollPending = false;
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  window.addEventListener('scroll', function () {
    if (scrollPending) return;
    scrollPending = true;
    setTimeout(function () { scrollPending = false; scrollMemo[scrollKey] = window.scrollY; }, 120);
  }, { passive: true });
  window.addEventListener('popstate', function (e) { fromHistory = !!(e.state && typeof e.state.spIdx === 'number'); });

  /* ===== Menu: docked sidebar on desktop, drawer on phones/tablets ===== */
  function isDrawerMode() { return window.matchMedia('(max-width: 999px)').matches; }
  function setMenuExpanded(v) { [menuBtn, tabMenu].forEach(function (b) { if (b) b.setAttribute('aria-expanded', v ? 'true' : 'false'); }); }
  function openDrawer() {
    if (!isDrawerMode()) return;
    document.body.classList.add('drawer-open');
    backdrop.hidden = false;
    setMenuExpanded(true);
    var target = sidenav.querySelector('.sidenav__close');
    setTimeout(function () { if (target) target.focus(); }, 60);
  }
  function closeDrawer() {
    if (!document.body.classList.contains('drawer-open')) return;
    document.body.classList.remove('drawer-open');
    backdrop.hidden = true;
    setMenuExpanded(false);
  }
  if (menuBtn) menuBtn.addEventListener('click', function () { openDrawer(); });
  if (tabMenu) tabMenu.addEventListener('click', function () { if (document.body.classList.contains('drawer-open')) closeDrawer(); else openDrawer(); });
  document.getElementById('nav-close').addEventListener('click', function () { closeDrawer(); if (menuBtn) menuBtn.focus(); });
  backdrop.addEventListener('click', closeDrawer);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && document.body.classList.contains('drawer-open')) { closeDrawer(); if (menuBtn) menuBtn.focus(); } });
  sidenav.addEventListener('click', function (e) {
    var m = e.target.closest('[data-more]');
    if (!m) return;
    closeDrawer();
    if (m.getAttribute('data-more') === 'display' && window.openDisplayPanel) window.openDisplayPanel();
    if (m.getAttribute('data-more') === 'backup') { var bk = document.getElementById('backup'); if (bk) bk.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  });
  sidenav.addEventListener('click', function (e) { var a = e.target.closest('a'); if (a && a.getAttribute('href') === location.hash) closeDrawer(); });
  /* ---------- Sidebar button: three views on iPad and desktop ----------
     Wide screens (sidebar docked, 1000px and up): sidebar shown -> sidebar hidden -> full screen -> shown.
     iPad portrait (721-999px, where the sidebar is a drawer): normal -> full screen -> normal.
     Full screen hides the top bar, sidebar, bottom tabs and chapter contents rail so only the page shows.
     A small floating button in the top-right corner (or Esc) brings everything back, out of the way of
     the page's own buttons. Full screen is never remembered across reloads: the app
     always opens with its navigation in place. */
  var viewRoot = document.documentElement;
  var collapseBtn = document.getElementById('collapse-btn');
  var wideNav = window.matchMedia('(min-width: 1000px)');
  var ICON_PANEL = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="15" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9.5 5v14" stroke="currentColor" stroke-width="2"/></svg>';
  var ICON_EXPAND = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var ICON_SHRINK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var focusExit = document.createElement('button');
  focusExit.type = 'button'; focusExit.className = 'focus-exit'; focusExit.id = 'focus-exit'; focusExit.hidden = true;
  focusExit.innerHTML = ICON_SHRINK;
  document.body.appendChild(focusExit);
  var collapsedBeforeFocus = false, focusIdle = null;
  viewRoot.classList.toggle('nav-collapsed', !!store.get('navCollapsed', false));
  function inFocus() { return viewRoot.classList.contains('focus-mode'); }
  function nextView() {
    if (inFocus()) return 'show';
    if (wideNav.matches && !viewRoot.classList.contains('nav-collapsed')) return 'hide';
    return 'focus';
  }
  function labelCollapse() {
    var n = nextView(), key = n === 'hide' ? 'sidebar.hide' : n === 'focus' ? 'sidebar.focus' : 'sidebar.show';
    collapseBtn.setAttribute('aria-label', t(key));
    collapseBtn.setAttribute('title', t(key));
    collapseBtn.setAttribute('aria-expanded', String(!viewRoot.classList.contains('nav-collapsed') && !inFocus()));
    collapseBtn.innerHTML = n === 'hide' ? ICON_PANEL : ICON_EXPAND;
    focusExit.setAttribute('aria-label', t('focus.exit'));
    focusExit.setAttribute('title', t('focus.exit') + ' (Esc)');
  }
  function topPx() { return parseFloat(viewRoot.style.getPropertyValue('--top')) || 0; }
  /* Keep the line you were reading in the same place while the bars come and go. */
  function keepPlace(change) {
    var main = document.getElementById('main') || document.body, el = null, before = 0, gap = 0;
    if (window.scrollY > 0) {
      var r = main.getBoundingClientRect(), y0 = topPx();
      el = document.elementFromPoint(Math.min(Math.max(r.left + r.width / 2, 1), window.innerWidth - 1), y0 + 12);
      if (el && el.closest('.topbar, .sidenav, .focus-exit, .tabbar')) el = null;
      if (el) { before = el.getBoundingClientRect().top; gap = before - y0; }
    }
    change();
    if (el && el.isConnected) {
      var diff = el.getBoundingClientRect().top - (topPx() + gap);
      if (Math.abs(diff) > 1) window.scrollTo({ top: window.scrollY + diff, behavior: 'instant' });
    }
  }
  var standaloneApp = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
  function fsElement() { return document.fullscreenElement || document.webkitFullscreenElement || null; }
  function enterBrowserFullscreen() {   // also hides the browser's own bars where the browser allows it
    if (standaloneApp || fsElement()) return;
    var go = viewRoot.requestFullscreen || viewRoot.webkitRequestFullscreen;
    if (!go) return;
    try { var p = go.call(viewRoot); if (p && p.catch) p.catch(function () {}); } catch (e) { /* not allowed here: in-app full screen still works */ }
  }
  function leaveBrowserFullscreen() {
    if (!fsElement()) return;
    var stop = document.exitFullscreen || document.webkitExitFullscreen;
    try { var p = stop.call(document); if (p && p.catch) p.catch(function () {}); } catch (e) { /* already left */ }
  }
  function wakeExit() {
    if (!inFocus()) return;
    focusExit.classList.remove('is-idle');
    clearTimeout(focusIdle);
    focusIdle = setTimeout(function () { focusExit.classList.add('is-idle'); }, 2500);
  }
  function setNavView(v) {
    keepPlace(function () {
      if (v === 'focus') {
        if (document.body.classList.contains('drawer-open') && typeof closeDrawer === 'function') closeDrawer();
        collapsedBeforeFocus = viewRoot.classList.contains('nav-collapsed');
        viewRoot.classList.add('focus-mode', 'nav-collapsed');
        focusExit.hidden = false;
      } else {
        var collapsed = v === 'hidden' || (v === 'restore' && collapsedBeforeFocus);
        viewRoot.classList.remove('focus-mode');
        viewRoot.classList.toggle('nav-collapsed', collapsed);
        store.set('navCollapsed', collapsed);
        focusExit.hidden = true;
        focusExit.classList.remove('is-idle');
      }
      setTopVar();
    });
    if (v === 'focus') { enterBrowserFullscreen(); wakeExit(); } else leaveBrowserFullscreen();
    labelCollapse();
  }
  /* Leaving full screen: back to "sidebar shown" on wide screens (end of the cycle); elsewhere, as it was. */
  function exitFocus() { setNavView(wideNav.matches ? 'shown' : 'restore'); }
  collapseBtn.addEventListener('click', function () {
    var n = nextView();
    setNavView(n === 'hide' ? 'hidden' : n === 'focus' ? 'focus' : 'shown');
  });
  focusExit.addEventListener('click', function () { exitFocus(); collapseBtn.focus(); });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || !inFocus() || document.body.classList.contains('drawer-open') || document.querySelector('dialog[open]')) return;
    exitFocus(); collapseBtn.focus();
  });
  ['fullscreenchange', 'webkitfullscreenchange'].forEach(function (ev) {
    document.addEventListener(ev, function () { if (!fsElement() && inFocus()) exitFocus(); });   // browser's own Esc / X
  });
  ['mousemove', 'touchstart'].forEach(function (ev) { document.addEventListener(ev, wakeExit, { passive: true }); });
  if (wideNav.addEventListener) wideNav.addEventListener('change', labelCollapse); else if (wideNav.addListener) wideNav.addListener(labelCollapse);
  labelCollapse();
  /* Keyboard: Ctrl/Cmd+\ presses the sidebar button (shown -> hidden -> full screen -> shown);
     "/" jumps to the search box from anywhere that is not a text field. */
  document.addEventListener('keydown', function (e) {
    if (e.key === '\\' && (e.ctrlKey || e.metaKey) && !e.altKey) {
      if (inFocus()) { e.preventDefault(); exitFocus(); return; }
      if (collapseBtn.offsetParent !== null) { e.preventDefault(); collapseBtn.click(); }
      return;
    }
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
    var tg = e.target, tag = tg && tg.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (tg && tg.isContentEditable)) return;
    var q = document.getElementById('q');
    if (!q) return;
    e.preventDefault();
    if (inFocus()) exitFocus();
    if (document.body.classList.contains('drawer-open') && typeof closeDrawer === 'function') closeDrawer();
    q.focus(); if (q.select) q.select();
  });

  /* APP_LINKS minus this app's own entry (matched on the repo slug at the end of the URL). Menu only: never tiles, search or tabs. */
  function otherApps() {
    if (!window.SHOW_OTHER_APPS) return [];   // off until she is ready to interlink the apps (data/app-meta.js)
    var me = String(META.repo || '').toLowerCase();
    return APP_LINKS.filter(function (a) {
      if (!a || !a.name || !/^https?:\/\//i.test(String(a.href || ''))) return false;
      var slug = String(a.href).replace(/[?#].*$/, '').replace(/\/+$/, '').split('/').pop().toLowerCase();
      return !me || slug !== me;
    });
  }
  function currentKey() { var p = parts(); return p.length ? p[0] : 'home'; }
  function buildNav() {
    var cur = location.hash || '#/';
    if (cur === '#') cur = '#/';
    var groups = [], byName = {};
    NAV.forEach(function (n) {
      var g = n.group || 'Menu';
      if (!byName[g]) { byName[g] = { label: g, items: [] }; groups.push(byName[g]); }
      byName[g].items.push(n);
    });
    var html = groups.map(function (g) {
      return '<div class="nav-group"><div class="nav-label">' + esc(NAV_GROUPS[g.label] ? t(NAV_GROUPS[g.label]) : g.label) + '</div><ul>' + g.items.map(function (n) {
        if (n.external) return '<li><a class="nav-item" href="' + esc(n.href) + '" target="_blank" rel="noopener">' + icon(n.icon) + '<span>' + esc(navLabel(n)) + '</span><span class="sr-only"> ' + esc(t('nav.newTab')) + '</span></a></li>';
        var active = n.href === cur || (n.match && n.match.indexOf(currentKey()) > -1) || n.href === '#/' + currentKey();
        return '<li><a class="nav-item' + (active ? ' is-active' : '') + '" href="' + esc(n.href) + '"' + (active ? ' aria-current="page"' : '') + '>' + icon(n.icon) + '<span>' + esc(navLabel(n)) + '</span>' +
          (n.badge ? '<span class="badge" data-badge="' + esc(n.badge) + '" hidden></span>' : '') + '</a></li>';
      }).join('') + '</ul></div>';
    }).join('');
    var others = otherApps();
    if (others.length) {
      html += '<div class="nav-group"><div class="nav-label">' + esc(t('nav.otherApps')) + '</div><ul>' + others.map(function (a) {
        return '<li><a class="nav-item" href="' + esc(a.href) + '" target="_blank" rel="noopener">' + icon('external') + '<span>' + esc(a.name) + '</span><span class="sr-only"> ' + esc(t('nav.newTab')) + '</span></a></li>';
      }).join('') + '</ul></div>';
    }
    html += '<div class="nav-group nav-group--more"><ul>' +
      '<li><button type="button" class="nav-item" data-more="display"><span class="nav-item__aa" aria-hidden="true">A<small>A</small></span><span>' + esc(t('more.display')) + '</span></button></li>' +
      '<li><button type="button" class="nav-item" data-more="backup"><svg class="nav-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v11m0 0l-4-4m4 4l4-4M5 15v3a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg><span>' + esc(t('more.backup')) + '</span></button></li>' +
      '</ul></div>';
    document.getElementById('sidenav-body').innerHTML = html;
    var tabs = document.querySelectorAll('.tabbar [data-tab]');
    var key = currentKey();
    for (var i = 0; i < tabs.length; i++) {
      var on = tabs[i].getAttribute('data-tab') === key;
      if (tabs[i].tagName === 'A') { tabs[i].classList.toggle('is-active', on); if (on) tabs[i].setAttribute('aria-current', 'page'); else tabs[i].removeAttribute('aria-current'); }
    }
  }

  /* ===== What's new: unseen badge keyed on the version string ===== */
  function latestNewsVersion() { return CHANGELOG.length ? String(CHANGELOG[0].version) : ''; }
  function seenNewsVersion() {
    var s = store.get('seenNews', null);
    if (s == null) { s = latestNewsVersion(); store.set('seenNews', s); }   // brand-new visitors start up to date
    return s;
  }
  function unseenNews() {
    var seen = seenNewsVersion(), out = [];
    for (var i = 0; i < CHANGELOG.length; i++) {
      if (String(CHANGELOG[i].version) === seen) return out;
      out.push(CHANGELOG[i]);
    }
    return out;
  }
  function updateNavBadges() {
    var n = unseenNews().length;
    var els = document.querySelectorAll('[data-badge="news"]');
    for (var i = 0; i < els.length; i++) { els[i].textContent = n; els[i].hidden = !n; }
  }

  /* ===== Search ===== */
  var sugIndex = -1, sugTimer = null, searchKind = '';
  function terms(q) { return String(q).toLowerCase().replace(/[^\p{L}\p{N}\-\s.]/gu, ' ').split(/\s+/).filter(function (t) { return t.length > 0; }); }
  function runSearch(q) {
    var ts = terms(q);
    if (!ts.length) return [];
    var out = [];
    shellIndex().concat(window.HowTo ? HowTo.searchEntries().map(function (e) { e.kind = 'Guide'; return e; }) : [], SEARCH_INDEX).forEach(function (e) {
      var t = String(e.title || '').toLowerCase(), x = String(e.text || '').toLowerCase(), score = 0, ok = true;
      ts.forEach(function (w) {
        var iT = t.indexOf(w), iX = x.indexOf(w);
        if (iT < 0 && iX < 0) { ok = false; return; }
        if (iT >= 0) score += iT === 0 ? 6 : 4;
        if (iX >= 0) score += 1;
      });
      if (ok) out.push({ e: e, score: score });
    });
    out.sort(function (a, b) { return b.score - a.score; });
    return out.map(function (r) { return r.e; });
  }
  function highlight(text, ts) {
    text = String(text == null ? '' : text);
    if (!ts.length) return esc(text);
    var re = new RegExp('(' + ts.map(escRe).join('|') + ')', 'gi');
    return text.split(re).map(function (seg, i) { return i % 2 ? '<mark>' + esc(seg) + '</mark>' : esc(seg); }).join('');
  }
  function snippet(text, ts, len) {
    text = String(text || '');
    if (text.length <= len) return text;
    var low = text.toLowerCase(), at = -1;
    for (var i = 0; i < ts.length && at < 0; i++) at = low.indexOf(ts[i]);
    var start = Math.max(0, (at < 0 ? 0 : at) - 40);
    return (start > 0 ? '…' : '') + text.slice(start, start + len) + (start + len < text.length ? '…' : '');
  }
  function openSuggest(q) {
    q = String(q || '').trim();
    if (!q) { closeSuggest(); return; }
    var ts = terms(q), res = runSearch(q), shown = res.slice(0, 6);
    sugIndex = -1;
    qInput.removeAttribute('aria-activedescendant');
    if (!shown.length) {
      suggestBox.innerHTML = '<div class="suggest__empty">' + esc(tf('search.noMatches', { q: q })) + '</div>';
    } else {
      suggestBox.innerHTML = shown.map(function (e, i) {
        return '<a class="suggest__item" role="option" id="sug-' + i + '" href="' + esc(e.href) + '" aria-selected="false"><span class="suggest__meta"><span class="kind">' + esc(e.kind || '') + '</span><span>' + highlight(e.title, ts) + '</span></span><span class="suggest__text">' + highlight(snippet(e.text, ts, 140), ts) + '</span></a>';
      }).join('') + '<a class="suggest__item suggest__all" role="option" id="sug-all" href="#/search/' + encodeURIComponent(q) + '" aria-selected="false">' + esc(tf(res.length === 1 ? 'search.seeAll1' : 'search.seeAllN', { n: res.length })) + '</a>';
    }
    suggestBox.hidden = false;
    qInput.setAttribute('aria-expanded', 'true');
  }
  function closeSuggest() {
    if (!suggestBox) return;
    suggestBox.hidden = true; sugIndex = -1;
    qInput.setAttribute('aria-expanded', 'false');
    qInput.removeAttribute('aria-activedescendant');
  }
  function moveSug(d) {
    var items = suggestBox.querySelectorAll('.suggest__item');
    if (!items.length) return;
    sugIndex = (sugIndex + d + items.length) % items.length;
    items.forEach(function (it, i) { it.setAttribute('aria-selected', String(i === sugIndex)); });
    qInput.setAttribute('aria-activedescendant', items[sugIndex].id);
    items[sugIndex].scrollIntoView({ block: 'nearest' });
  }
  qInput.addEventListener('input', function () {
    clearTimeout(sugTimer);
    sugTimer = setTimeout(function () { openSuggest(qInput.value); }, 110);
  });
  qInput.addEventListener('focus', function () { if (qInput.value.trim()) openSuggest(qInput.value); });
  qInput.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown') { e.preventDefault(); if (suggestBox.hidden) openSuggest(qInput.value); moveSug(1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); moveSug(-1); }
    else if (e.key === 'Escape') { closeSuggest(); qInput.blur(); }
    else if (e.key === 'Enter') {
      e.preventDefault();
      var items = suggestBox.querySelectorAll('.suggest__item');
      var target = sugIndex > -1 && items[sugIndex] ? items[sugIndex].getAttribute('href') : (qInput.value.trim() ? '#/search/' + encodeURIComponent(qInput.value.trim()) : null);
      closeSuggest();
      if (target) { if (location.hash === target) route(); else location.hash = target; qInput.blur(); }
    }
  });
  suggestBox.addEventListener('mousedown', function (e) { e.preventDefault(); });
  /* Phones: the search field lives behind the top bar's search icon and opens full screen */
  function isPhone() { return window.matchMedia('(max-width: 720px)').matches; }
  function openSearch() { document.body.classList.add('search-open'); qInput.focus(); if (qInput.value.trim()) openSuggest(qInput.value); }
  function closeSearch() { document.body.classList.remove('search-open'); closeSuggest(); }
  window.openSearch = function () { if (isPhone()) openSearch(); else { qInput.focus(); qInput.select(); } };
  var searchBtn = document.getElementById('search-btn'), searchCancel = document.getElementById('search-cancel');
  if (searchBtn) searchBtn.addEventListener('click', function () { openSearch(); });
  if (searchCancel) searchCancel.addEventListener('click', function () { qInput.value = ''; closeSearch(); if (searchBtn) searchBtn.focus(); });
  qInput.addEventListener('keydown', function (e) { if (e.key === 'Escape' && document.body.classList.contains('search-open')) closeSearch(); });
  window.addEventListener('hashchange', function () { if (document.body.classList.contains('search-open')) closeSearch(); });
  qInput.addEventListener('blur', function () { setTimeout(closeSuggest, 120); });
  document.addEventListener('keydown', function (e) {
    if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && !(e.target.matches && e.target.matches('input, textarea, select'))) { e.preventDefault(); window.openSearch(); qInput.select(); }
  });

  /* ===== Hub home pieces (Dec 2026): eyebrow + headline + search field, one main card, tiles, one What's-new line ===== */
  function homeTop(eyebrow, headline) {
    return '<div class="home2__head"><p class="home2__eyebrow">' + esc(eyebrow) + '</p><h1 class="home2__h">' + esc(headline) + '</h1></div>' +
      '<button type="button" class="home2__search" data-open-search><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M15.5 15.5L20 20" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><span>' + esc(t('search.placeholder')) + '</span></button>';
  }
  function homeCard(href, kicker, title, meta) {
    return '<a class="resume" href="' + esc(href) + '"><span class="resume__ico" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="currentColor"/></svg></span><span class="resume__body"><span class="resume__k">' + esc(kicker) + '</span><span class="resume__t">' + esc(title) + '</span>' + (meta ? '<span class="resume__m">' + esc(meta) + '</span>' : '') + '</span><svg class="resume__go" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></a>';
  }
  function hubTile(href, ico, title, meta) { return '<a class="hub" href="' + esc(href) + '">' + icon(ico, 'hub__ico') + '<span class="hub__t">' + esc(title) + '</span>' + (meta ? '<span class="hub__m">' + esc(meta) + '</span>' : '') + '</a>'; }
  function homeNews() {
    var e = CHANGELOG[0]; if (!e) return '';
    return '<a class="home2__news" href="#/whats-new">' + (unseenNews().length ? '<span class="home2__dot" aria-hidden="true"></span>' : '') + '<span>' + esc(tf('home.newIn', { version: e.version, title: e.title })) + '</span><span class="home2__see">' + esc(t('home.see')) + '</span></a>';
  }
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-open-search]') && window.openSearch) window.openSearch(); });

  /* ===== Views ===== */
  var VIEWS = {};
  VIEWS['how-to-use'] = function (id) { return HowTo.page(id); };   // js/tour.js + data/howto.js
  var AFTER = {};      // optional: AFTER.myScreen = function (arg) { ...wire events after render... }
  var TITLES = { home: '' };   // key -> page title (the shell's own titles come from SHELL_TITLES)
  var SHELL_TITLES = { 'whats-new': 'nav.whatsNew', about: 'nav.about', search: 'search.title' };

  VIEWS['whats-new'] = function () {
    var unseen = {};
    unseenNews().forEach(function (e) { unseen[String(e.version)] = true; });
    var html = '<div class="wrap page news"><header class="page__head"><h1>' + esc(t('nav.whatsNew')) + '</h1><p>' + esc(t('news.intro1')) + '<span class="news__new">' + esc(t('news.new')) + '</span>' + esc(t('news.intro2')) + '</p></header>' +
      CHANGELOG.map(function (e) {
        var isNew = !!unseen[String(e.version)];
        return '<article class="news__entry' + (isNew ? ' is-new' : '') + '"><div class="news__date"><time datetime="' + esc(e.date) + '">' + esc(fmtDate(e.date)) + '</time><span class="news__ver">' + esc(tf('news.version', { v: e.version })) + '</span>' + (isNew ? '<span class="news__new">' + esc(t('news.new')) + '</span>' : '') + '</div>' +
          '<div class="news__body"><h2>' + esc(e.title) + '</h2>' + (e.summary ? '<p>' + esc(e.summary) + '</p>' : '') + '<ul>' +
          (e.items || []).map(function (it) {
            var ty = String(it.type || 'feature'), tyLabel = t('news.type.' + ty);
            if (tyLabel === 'news.type.' + ty) tyLabel = ty.charAt(0).toUpperCase() + ty.slice(1);
            return '<li><span class="news__type news__type--' + esc(ty) + '">' + esc(tyLabel) + '</span><span class="news__text">' + esc(it.text) + (it.href ? ' <a href="' + esc(it.href) + '">' + esc(t('news.open')) + '</a>' : '') + '</span></li>';
          }).join('') + '</ul></div></article>';
      }).join('') +
      '<p class="news__note">' + esc(t('news.note')) + '<a href="mailto:isaymotion@gmail.com">isaymotion@gmail.com</a>.</p></div>';
    store.set('seenNews', latestNewsVersion());   // opening the page marks everything as seen
    return html;
  };

  function segGroup(name, label, opts, cur) {   // opts: [[value, label], ...]; radios inside the shared .seg control
    return '<fieldset class="setting"><legend>' + esc(label) + '</legend><div class="seg">' + opts.map(function (o) {
      return '<label><input type="radio" name="' + esc(name) + '" value="' + esc(o[0]) + '"' + (cur === o[0] ? ' checked' : '') + '><span>' + esc(o[1]) + '</span></label>';
    }).join('') + '</div></fieldset>';
  }
  VIEWS.about = function () {
    var sizes = TEXT_SIZES.map(function (z) { return [z[0], t(z[1])]; });
    return '<div class="wrap page"><header class="page__head"><h1>' + esc(t('nav.about')) + '</h1><p>' + esc(META.tagline || '') + '</p></header>' +
      '<div class="prose"><p><strong>' + esc(APP_NAME) + '</strong> · ' + esc(t('about.version')) + ' ' + esc(META.version || '') + '</p><p>' + esc(ATTRIBUTION) + '</p></div>' +
      '<h2>' + esc(t('about.settings')) + '</h2><div class="card">' +
        segGroup('lang', t('about.language'), [['en', t('about.langEn')], ['tl', t('about.langTl')]], lang) +
        segGroup('theme', t('theme.title'), [['auto', t('theme.auto')], ['light', t('theme.light')], ['dark', t('theme.dark')]], getTheme()) +
        segGroup('aboutTextSize', t('textsize.title'), sizes, String(store.get('textSize', '100'))) +
        (window.Skins ? Skins.pickerHTML(t('skin.title')) : '') +
      '</div>' +
      '<h2>' + esc(t('about.tips')) + '</h2><div class="card"><ul class="prose" style="margin:0;padding-left:1.2em">' +
        [1, 2, 3, 4, 5].map(function (i) { return '<li>' + rich(t('about.tip' + i)) + '</li>'; }).join('') +
      '</ul></div></div>';
  };

  VIEWS.search = function (q) {
    q = String(q || '');
    var ts = terms(q), res = runSearch(q);
    var kinds = [];
    res.forEach(function (e) { var k = e.kind || ''; if (k && kinds.indexOf(k) < 0) kinds.push(k); });
    if (searchKind && kinds.indexOf(searchKind) < 0) searchKind = '';
    var shown = searchKind ? res.filter(function (e) { return e.kind === searchKind; }) : res;
    return '<div class="wrap page search-page"><header class="page__head"><h1>' + esc(t('search.title')) + '</h1><p>' +
        esc(q ? tf(shown.length === 1 ? 'search.count1' : 'search.countN', { n: shown.length, q: q }) : t('search.prompt')) + '</p></header>' +
      (kinds.length > 1 ? '<div class="filters" role="group" aria-label="' + esc(t('search.filterBy')) + '"><button type="button" class="filter" data-kind="" aria-pressed="' + (!searchKind) + '">' + esc(t('search.all')) + '</button>' +
        kinds.map(function (k) { return '<button type="button" class="filter" data-kind="' + esc(k) + '" aria-pressed="' + (searchKind === k) + '">' + esc(k) + '</button>'; }).join('') + '</div>' : '') +
      (shown.length
        ? '<div class="results">' + shown.map(function (e) {
            return '<div class="result"><a href="' + esc(e.href) + '"><span class="result__meta"><span class="kind">' + esc(e.kind || '') + '</span></span><span class="result__title">' + highlight(e.title, ts) + '</span><span class="result__text">' + highlight(snippet(e.text, ts, 220), ts) + '</span></a></div>';
          }).join('') + '</div>'
        : (q ? '<div class="empty"><h2>' + esc(t('search.noneTitle')) + '</h2><p>' + esc(t('search.noneText')) + '</p></div>' : ''))
      + '</div>';
  };
  AFTER.search = function (q) { if (qInput && document.activeElement !== qInput) qInput.value = q || ''; };

  function missingView() {
    return '<div class="wrap page"><div class="empty"><h2>' + esc(t('notfound.title')) + '</h2><p>' + esc(t('notfound.text')) + '</p><p><a class="btn btn--solid" href="#/">' + esc(t('notfound.home')) + '</a></p></div></div>';
  }

  /* ===== APP VIEWS: add your screens here =====
     1. Add a function to VIEWS that returns an HTML string:   VIEWS.birthdays = function (arg) { return '<div class="wrap page">...</div>'; };
        (arg = the part of the hash after the screen name, e.g. #/birthdays/march -> 'march'.) Use esc() on all data.
     2. Add one entry to NAV above (label, href '#/birthdays', icon key from ICONS, group).
     3. Optional: add rows to SEARCH_INDEX, an entry to TITLES, and AFTER.birthdays = function () { ... } to wire events.
     The Example screen below shows the reusable classes from css/app.css. Delete it when you no longer need it. */
  /* ===================================================================================
     DUTYSCHED SCREENS
     Data on this device (all under PREFIX, so the footer backup covers it):
       roster   [{id, name, short, email, year, activeFrom, activeUntil, chiefFrom, chiefUntil, note}]
       unavail  [{id, rid, from, to, kind, note}]   kind: leave | conference | exam | request | other
       hol      {added: [{date, name, kind}], hidden: ['YYYY-MM-DD|Name', ...]}
     No resident's name is ever in this repository. Built-in data: window.HOLIDAYS (data/holidays.js),
     window.HOSPITAL (data/hospital.js, shared with the other apps).
       rules, duty, pubs   see DUTY GRID below
     =================================================================================== */
  var HOSP = window.HOSPITAL || {};
  var WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var KINDS = ['leave', 'conference', 'exam', 'request', 'other'];

  function isoDate(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function today() { return isoDate(new Date()); }
  function validIso(s) { return /^\d{4}-\d{2}-\d{2}$/.test(String(s || '')) && !isNaN(new Date(s + 'T00:00:00').getTime()); }
  function validMonth(s) { return /^\d{4}-(0[1-9]|1[0-2])$/.test(String(s || '')); }
  function monthLabel(ym) { var p = ym.split('-'); return MONTHS[+p[1] - 1] + ' ' + p[0]; }
  function shortDate(iso) { var d = new Date(iso + 'T00:00:00'); return WD[d.getDay()] + ' ' + d.getDate() + ' ' + MONTHS[d.getMonth()].slice(0, 3); }
  function addMonths(ym, n) { var p = ym.split('-'), d = new Date(+p[0], +p[1] - 1 + n, 1); return d.getFullYear() + '-' + pad2(d.getMonth() + 1); }
  function daysIn(ym) { var p = ym.split('-'); return new Date(+p[0], +p[1], 0).getDate(); }
  function monthStart(ym) { return ym + '-01'; }
  function monthEnd(ym) { return ym + '-' + pad2(daysIn(ym)); }
  /* The month the chief is drafting: next month, but never before January 2027 (first month of the app). */
  function defaultMonth() { var n = addMonths(today().slice(0, 7), 1); return n < '2027-01' ? '2027-01' : n; }
  function uid(p) { return p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function yearName(y) { return t('year.' + y) === 'year.' + y ? 'Year ' + y : t('year.' + y); }

  /* ----- Roster ----- */
  function roster() {
    var r = store.get('roster', null);
    return Array.isArray(r) ? r : [];
  }
  function saveRoster(r) { store.set('roster', r); rebuildIndex(); }
  function resident(id) { var r = roster(); for (var i = 0; i < r.length; i++) if (r[i].id === id) return r[i]; return null; }
  function inRange(d, from, until) { return (!from || d >= from) && (!until || d <= until); }
  function isChiefOn(r, d) { return !!(r.chiefFrom || r.chiefUntil) && inRange(d, r.chiefFrom, r.chiefUntil); }
  function isActiveOn(r, d) { return inRange(d, r.activeFrom, r.activeUntil); }
  /* Status for a whole month: chief (any day of the month), pool (active the whole month), part (active part of it), out. */
  function monthStatus(r, ym) {
    var a = monthStart(ym), b = monthEnd(ym);
    if (isChiefOn(r, a) || isChiefOn(r, b)) return 'chief';
    var startsIn = !r.activeFrom || r.activeFrom <= b, endsAfter = !r.activeUntil || r.activeUntil >= a;
    if (!startsIn || !endsAfter) return 'out';
    if ((r.activeFrom && r.activeFrom > a) || (r.activeUntil && r.activeUntil < b)) return 'part';
    return 'pool';
  }
  function poolFor(ym) { return roster().filter(function (r) { var s = monthStatus(r, ym); return s === 'pool' || s === 'part'; }); }
  function byYearThenName(a, b) { return (b.year - a.year) || a.name.localeCompare(b.name); }
  /* Short name for the calendar: the chosen short name, else first name + surname ("Juan Dela Cruz", "Juan Dela Cruz Jr."). */
  function displayName(r) {
    if (r.short) return r.short;
    var w = String(r.name || '').split(/\s+/).filter(Boolean), suf = '';
    if (w.length > 2 && /^(jr|sr|ii|iii|iv)\.?$/i.test(w[w.length - 1])) suf = ' ' + w.pop();
    var firstName = /^ma\.?$/i.test(w[0]) && w.length > 2 ? w[0] + ' ' + w[1] : w[0];
    return w.length > 1 ? firstName + ' ' + w[w.length - 1] + suf : (w[0] || '');
  }

  /* ----- Unavailability (leave, conferences, exams, requested days off) ----- */
  function unavail() { var u = store.get('unavail', []); return Array.isArray(u) ? u : []; }
  function saveUnavail(u) { store.set('unavail', u); }
  function unavailOn(d) { return unavail().filter(function (u) { return u.from <= d && (u.to || u.from) >= d; }); }
  function unavailInMonth(ym) { var a = monthStart(ym), b = monthEnd(ym); return unavail().filter(function (u) { return u.from <= b && (u.to || u.from) >= a; }); }

  /* ----- Holidays: built-in list + the chief's own additions, minus the ones hidden ----- */
  function holState() { var h = store.get('hol', null); return h && typeof h === 'object' ? { added: h.added || [], hidden: h.hidden || [] } : { added: [], hidden: [] }; }
  function holKey(h) { return h.date + '|' + h.name; }
  function holidays(opts) {
    var st = holState(), hidden = {};
    st.hidden.forEach(function (k) { hidden[k] = true; });
    var all = (window.HOLIDAYS || []).map(function (h) { return { date: h.date, name: h.name, kind: h.kind || 'regular', tentative: !!h.tentative, builtIn: true }; })
      .concat(st.added.map(function (h) { return { date: h.date, name: h.name, kind: h.kind || 'local', added: true }; }));
    all.forEach(function (h) { h.hidden = !!hidden[holKey(h)]; });
    if (!(opts && opts.withHidden)) all = all.filter(function (h) { return !h.hidden; });
    return all.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : a.name.localeCompare(b.name); });
  }
  function holidaysOn(d) { return holidays().filter(function (h) { return h.date === d; }); }

  /* ----- Search: screens, residents and holidays ----- */
  function rebuildIndex() {
    SEARCH_INDEX.length = 0;
    NAV.forEach(function (n) { if (n.blurb) SEARCH_INDEX.push({ title: navLabel(n), text: t(n.blurb), href: n.href, kind: t('search.kindScreen') }); });
    roster().forEach(function (r) {
      SEARCH_INDEX.push({ title: r.name, text: [r.short, yearName(r.year), r.note].filter(Boolean).join(' · '), href: '#/resident/' + encodeURIComponent(r.id), kind: t('nav.roster') });
    });
    holidays().forEach(function (h) {
      SEARCH_INDEX.push({ title: h.name, text: fmtDate(h.date) + ' · ' + t('hol.kind.' + h.kind), href: '#/month/' + h.date.slice(0, 7), kind: t('nav.holidays') });
    });
  }

  function pill(text, mod) { return '<span class="pill' + (mod ? ' pill--' + mod : '') + '">' + esc(text) + '</span>'; }
  function statusPill(r, ym) {
    var s = monthStatus(r, ym);
    return s === 'chief' ? pill(t('roster.chief'), 'chief') : s === 'out' ? pill(t('roster.out'), 'muted') : s === 'part' ? pill(t('roster.part'), 'warn') : '';
  }

  /* ----- Home ----- */
  function homeDuty(ym) {   // the last lines of the checklist
    function line(done, href, a, b) { return '<a class="check ' + (done ? 'is-done' : 'is-wait') + '" href="' + href + '"><span class="check__mark" aria-hidden="true">' + (done ? '✓' : '…') + '</span><span><strong>' + esc(a) + '</strong><span class="muted">' + esc(b) + '</span></span></a>'; }
    if (!canEdit()) { var d = (store.get('pubs', null) || {})[ym]; return line(!!d, '#/month/' + ym, t(d ? 'duty.homePub' : 'duty.notYetH'), d ? tf('duty.pubOn', { when: fmtWhen(d.published) }) : t('duty.notYet')); }
    var c = dutyCtx(ym), f = dutyFill(c), n = dutyIssues(c).length;
    return line(!!c.rules.confirmed, '#/rules', t('home.rules'), t(c.rules.confirmed ? 'duty.homeRules' : 'home.rulesHint')) +
      line(f.need > 0 && f.got >= f.need && !n, '#/month/' + ym, tf('duty.filled', { got: f.got, need: f.need }), tf(n === 1 ? 'duty.warn1' : 'duty.warnN', { n: n }));
  }
  VIEWS.home = function () {
    var ym = defaultMonth(), pool = poolFor(ym), chief = roster().filter(function (r) { return monthStatus(r, ym) === 'chief'; })[0];
    var off = unavailInMonth(ym).length, hols = holidays().filter(function (h) { return h.date.slice(0, 7) === ym; });
    var tiles = NAV.filter(function (n) { return n.tile !== false && n.href !== '#/'; });
    return '<div class="wrap home2">' + homeTop(META.tagline || APP_NAME, t('home.h')) + syncStrip() + meCard() +
        homeCard('#/month/' + ym, t('home.open'), monthLabel(ym), tf('home.pool', { n: pool.length })) +
        '<div class="card checklist"><h2 class="checklist__h">' + esc(tf('home.ready', { month: monthLabel(ym) })) + '</h2>' +
          '<a class="check is-done" href="#/roster"><span class="check__mark" aria-hidden="true">✓</span><span><strong>' + esc(tf('home.pool', { n: pool.length })) + '</strong><span class="muted">' + esc(chief ? tf('home.chief', { name: displayName(chief) }) : t('home.noChief')) + '</span></span></a>' +
          '<a class="check is-done" href="#/holidays"><span class="check__mark" aria-hidden="true">✓</span><span><strong>' + esc(tf(hols.length === 1 ? 'home.hol1' : 'home.holN', { n: hols.length })) + '</strong><span class="muted">' + esc(t('home.holHint')) + '</span></span></a>' +
          '<a class="check' + (off ? ' is-done' : '') + '" href="#/month/' + ym + '"><span class="check__mark" aria-hidden="true">' + (off ? '✓' : '·') + '</span><span><strong>' + esc(tf(off === 1 ? 'home.off1' : 'home.offN', { n: off })) + '</strong><span class="muted">' + esc(t('home.offHint')) + '</span></span></a>' +
          homeDuty(ym) +
        '</div>' +
        '<div class="hubs">' + tiles.map(function (n) { return hubTile(n.href, n.icon, navLabel(n)); }).join('') + '</div>' + homeNews() +
      '</div>';
  };

  /* ----- Roster ----- */
  VIEWS.roster = function () {
    var ym = defaultMonth(), r = roster().slice().sort(byYearThenName), years = {};
    r.forEach(function (x) { (years[x.year] = years[x.year] || []).push(x); });
    var order = Object.keys(years).map(Number).sort(function (a, b) { return b - a; });
    return '<div class="wrap page"><header class="page__head"><h1>' + esc(t('nav.roster')) + '</h1><p>' + esc(tf(canEdit() ? 'roster.intro' : 'roster.introRead', { month: monthLabel(ym), n: poolFor(ym).length })) + '</p></header>' +
      (canEdit() ? '<div class="callout"><p class="callout__title">' + esc(t('roster.checkTitle')) + '</p>' + esc(t('roster.checkText')) + '</div>' +
      '<p><a class="btn btn--solid" href="#/resident/new">' + icon('plus', 'btn__ico') + esc(t('roster.add')) + '</a></p>' + bulkBox() : '') +
      (order.length ? '' : '<div class="empty"><h2>' + esc(t('roster.emptyTitle')) + '</h2><p>' + esc(t('roster.emptyText')) + '</p></div>') +
      order.map(function (y) {
        return '<h2>' + esc(yearName(y)) + ' <span class="muted count">' + years[y].length + '</span></h2><div class="list">' + years[y].map(function (x) {
          var n = unavail().filter(function (u) { return u.rid === x.id && (u.to || u.from) >= today(); }).length;
          return '<a class="item" href="#/resident/' + encodeURIComponent(x.id) + '"><span class="item__main"><strong>' + esc(x.name) + '</strong>' +
            '<span class="muted">' + esc([x.short, x.email || !canEdit() ? '' : t('roster.noEmail'), n ? tf(n === 1 ? 'roster.off1' : 'roster.offN', { n: n }) : ''].filter(Boolean).join(' · ')) + '</span></span>' + statusPill(x, ym) + '</a>';
        }).join('') + '</div>';
      }).join('') + '</div>';
  };
  function residentRead(r) {   // what a resident sees: dates away without the reason
    var mine = unavail().filter(function (u) { return u.rid === r.id && (u.to || u.from) >= today(); }).sort(function (a, b) { return a.from < b.from ? -1 : 1; });
    return '<div class="wrap page"><p class="crumb"><a href="#/roster">' + esc(t('nav.roster')) + '</a> / ' + esc(r.name) + '</p><header class="page__head"><h1>' + esc(r.name) + '</h1><p>' + esc(yearName(r.year)) + '</p></header>' +
      '<h2>' + esc(t('off.awayTitle')) + '</h2>' + (mine.length ? '<div class="list">' + mine.map(function (u) { return '<div class="item"><span class="item__main"><strong>' + esc(shortDate(u.from) + (u.to && u.to !== u.from ? ' – ' + shortDate(u.to) : '')) + '</strong></span></div>'; }).join('') + '</div>' : '<p class="muted">' + esc(t('off.awayNone')) + '</p>') + '</div>';
  }
  TITLES.resident = 'Resident';
  VIEWS.resident = function (id) {
    var isNew = id === 'new', r = isNew ? { id: '', name: '', short: '', email: '', year: 1, activeFrom: '', activeUntil: '', chiefFrom: '', chiefUntil: '', note: '' } : resident(id);
    if (!r || (isNew && !canEdit())) return missingView();
    if (!canEdit()) return residentRead(r);
    var levels = (HOSP.yearLevels || [1, 2, 3]);
    if (levels.indexOf(+r.year) < 0) levels = levels.concat([+r.year]);
    var mine = isNew ? [] : unavail().filter(function (u) { return u.rid === r.id; }).sort(function (a, b) { return a.from < b.from ? -1 : 1; });
    function field(name, label, val, type, hint) {
      return '<label class="field"><span class="field__l">' + esc(label) + '</span><input name="' + name + '" type="' + (type || 'text') + '" value="' + esc(val) + '"' + (name === 'name' ? ' required autocomplete="off"' : '') + '>' + (hint ? '<span class="field__h">' + esc(hint) + '</span>' : '') + '</label>';
    }
    return '<div class="wrap page"><p class="crumb"><a href="#/roster">' + esc(t('nav.roster')) + '</a> / ' + esc(isNew ? t('roster.add') : r.name) + '</p>' +
      '<header class="page__head"><h1>' + esc(isNew ? t('roster.add') : r.name) + '</h1></header>' +
      '<form class="form card" data-form="resident" data-id="' + esc(r.id) + '">' +
        field('name', t('f.name'), r.name, 'text') +
        field('short', t('f.short'), r.short, 'text', t('f.shortHint')) +
        field('email', t('f.email'), r.email || '', 'email', t('f.emailHint')) +
        '<label class="field"><span class="field__l">' + esc(t('f.year')) + '</span><select name="year">' + levels.map(function (y) { return '<option value="' + y + '"' + (+r.year === y ? ' selected' : '') + '>' + esc(yearName(y)) + '</option>'; }).join('') + '</select></label>' +
        '<div class="field__row">' + field('activeFrom', t('f.activeFrom'), r.activeFrom, 'date') + field('activeUntil', t('f.activeUntil'), r.activeUntil, 'date') + '</div>' +
        '<p class="field__h">' + esc(t('f.activeHint')) + '</p>' +
        '<div class="field__row">' + field('chiefFrom', t('f.chiefFrom'), r.chiefFrom, 'date') + field('chiefUntil', t('f.chiefUntil'), r.chiefUntil, 'date') + '</div>' +
        '<p class="field__h">' + esc(t('f.chiefHint')) + '</p>' +
        '<label class="field"><span class="field__l">' + esc(t('f.note')) + '</span><textarea name="note" rows="2">' + esc(r.note) + '</textarea></label>' +
        '<div class="form__acts"><button class="btn btn--solid" type="submit">' + esc(t('f.save')) + '</button>' +
          (isNew ? '<a class="btn" href="#/roster">' + esc(t('f.cancel')) + '</a>' : '<button class="btn btn--danger" type="button" data-act="del-resident" data-id="' + esc(r.id) + '">' + esc(t('f.remove')) + '</button>') +
          '<p class="form__status" role="status" id="form-status"></p></div>' +
      '</form>' +
      (isNew ? '' :
        '<h2>' + esc(t('off.title')) + '</h2><p class="muted">' + esc(t('off.intro')) + '</p>' +
        (mine.length ? '<div class="list">' + mine.map(function (u) {
          var past = (u.to || u.from) < today();
          return '<div class="item' + (past ? ' is-past' : '') + '"><span class="item__main"><strong>' + esc(shortDate(u.from) + (u.to && u.to !== u.from ? ' – ' + shortDate(u.to) : '')) + '</strong><span class="muted">' + esc([t('off.kind.' + u.kind), u.note].filter(Boolean).join(' · ')) + '</span></span>' +
            '<button class="link-btn" type="button" data-act="del-off" data-id="' + esc(u.id) + '" aria-label="' + esc(t('off.delete')) + '">' + esc(t('off.delete')) + '</button></div>';
        }).join('') + '</div>' : '<p class="muted">' + esc(t('off.none')) + '</p>') +
        '<form class="form card" data-form="off" data-rid="' + esc(r.id) + '"><div class="field__row">' +
          field('from', t('off.from'), '', 'date') + field('to', t('off.to'), '', 'date') + '</div>' +
          '<label class="field"><span class="field__l">' + esc(t('off.kind')) + '</span><select name="kind">' + KINDS.map(function (k) { return '<option value="' + k + '">' + esc(t('off.kind.' + k)) + '</option>'; }).join('') + '</select></label>' +
          field('note', t('off.note'), '', 'text') +
          '<div class="form__acts"><button class="btn btn--solid" type="submit">' + esc(t('off.add')) + '</button><p class="form__status" role="status" id="off-status"></p></div>' +
        '</form>') +
      '</div>';
  };

  /* ----- Month: calendar with weekends, holidays and who is unavailable ----- */
  VIEWS.month = function (ym, who) {
    if (!validMonth(ym)) ym = defaultMonth();
    if (who === 'me' && meId()) shareWho = meId();   // from "My duties" on Home
    var p = ym.split('-'), first = new Date(+p[0], +p[1] - 1, 1).getDay(), n = daysIn(ym), names = {}, cells = '', g = gridModel(ym);
    roster().forEach(function (r) { names[r.id] = displayName(r); });
    for (var i = 0; i < first; i++) cells += '<div class="cal__day is-blank" aria-hidden="true"></div>';
    for (var d = 1; d <= n; d++) {
      var iso = ym + '-' + pad2(d), dow = new Date(+p[0], +p[1] - 1, d).getDay(), hs = holidaysOn(iso), us = unavailOn(iso);
      var cls = 'cal__day' + (dow === 0 || dow === 6 ? ' is-weekend' : '') + (hs.length ? ' is-holiday' : '') + (iso === today() ? ' is-today' : '');
      cells += '<div class="' + cls + '"><span class="cal__n"><span class="cal__wd">' + WD[dow] + ' </span>' + d + '</span>' +
        hs.map(function (h) { return '<span class="cal__hol' + (h.tentative ? ' is-tentative' : '') + '">' + esc(h.name) + '</span>'; }).join('') +
        us.map(function (u) { return '<span class="cal__off cal__off--' + esc(u.kind) + '" title="' + esc(t('off.kind.' + u.kind) + (u.note ? ': ' + u.note : '')) + '">' + esc(names[u.rid] || '?') + '</span>'; }).join('') +
        (g ? '<div class="dday">' + g.slots.map(function (s) { return cellHTML(g, s, iso, true); }).join('') + '</div>' : '') +   // phones: duties sit in the day list; wider screens use the grid
        '</div>';
    }
    for (i = (first + n) % 7; i && i < 7; i++) cells += '<div class="cal__day is-blank" aria-hidden="true"></div>';
    var pool = poolFor(ym).sort(byYearThenName), chief = roster().filter(function (r) { return monthStatus(r, ym) === 'chief'; });
    var offs = unavailInMonth(ym).sort(function (a, b) { return a.from < b.from ? -1 : 1; });
    var hols = holidays().filter(function (h) { return h.date.slice(0, 7) === ym; });
    var wk = 0; for (d = 1; d <= n; d++) { var w = new Date(+p[0], +p[1] - 1, d).getDay(); if (w === 0 || w === 6) wk++; }
    return '<div class="wrap page page--month"><header class="page__head month__head"><h1><span class="print-only">' + esc(t('duty.printH')) + ' </span>' + esc(monthLabel(ym)) + '</h1>' +
        '<p>' + esc(tf('month.summary', { days: n, weekend: wk, hol: hols.length, pool: pool.length })) + '</p>' +
        '<div class="month__nav"><a class="btn" href="#/month/' + addMonths(ym, -1) + '" aria-label="' + esc(t('month.prev')) + '">‹ ' + esc(monthLabel(addMonths(ym, -1)).split(' ')[0]) + '</a>' +
        '<a class="btn" href="#/month/' + addMonths(ym, 1) + '" aria-label="' + esc(t('month.next')) + '">' + esc(monthLabel(addMonths(ym, 1)).split(' ')[0]) + ' ›</a></div></header>' +
      dutyTop(g, ym) + '<h2 class="dcal-h">' + esc(t('duty.calH')) + '</h2>' +
      '<div class="cal" role="list" aria-label="' + esc(monthLabel(ym)) + '"><div class="cal__head" aria-hidden="true">' + WD.map(function (w) { return '<span>' + w + '</span>'; }).join('') + '</div><div class="cal__grid">' + cells + '</div></div>' +
      '<p class="legend muted"><span class="lg lg--weekend"></span>' + esc(t('month.lgWeekend')) + ' <span class="lg lg--hol"></span>' + esc(t('month.lgHol')) + ' <span class="cal__off">' + esc(t('month.lgName')) + '</span> ' + esc(t('month.lgOff')) + '</p>' +
      (g ? calendarBox(g, ym) + postsBox(g, ym) + tallyTable(g, ym) + whoTable(g, ym) + shareBox(g, ym) : '') + '<div class="month__cols"><section><h2>' + esc(tf('month.poolTitle', { n: pool.length })) + '</h2>' +
        (chief.length ? '<p class="muted">' + esc(tf('month.chiefLine', { name: chief.map(displayName).join(', ') })) + '</p>' : '') +
        '<div class="list">' + pool.map(function (r) { return '<a class="item" href="#/resident/' + encodeURIComponent(r.id) + '"><span class="item__main"><strong>' + esc(r.name) + '</strong><span class="muted">' + esc(yearName(r.year)) + '</span></span>' + statusPill(r, ym) + '</a>'; }).join('') + '</div></section>' +
      '<section><h2>' + esc(t('month.offTitle')) + '</h2>' +
        (offs.length ? '<div class="list">' + offs.map(function (u) {
          return '<a class="item" href="#/resident/' + encodeURIComponent(u.rid) + '"><span class="item__main"><strong>' + esc(names[u.rid] || '?') + '</strong><span class="muted">' + esc(shortDate(u.from) + (u.to && u.to !== u.from ? ' – ' + shortDate(u.to) : '') + ' · ' + t('off.kind.' + u.kind) + (u.note ? ' · ' + u.note : '')) + '</span></span></a>';
        }).join('') + '</div>' : '<p class="muted">' + esc(t('month.offNone')) + '</p>') +
      '</section></div></div>';
  };

  /* ----- Holidays ----- */
  VIEWS.holidays = function (year) {
    var all = holidays({ withHidden: true }), years = [];
    all.forEach(function (h) { var y = h.date.slice(0, 4); if (years.indexOf(y) < 0) years.push(y); });
    if (!year || years.indexOf(year) < 0) year = years.indexOf(defaultMonth().slice(0, 4)) > -1 ? defaultMonth().slice(0, 4) : (years[years.length - 1] || String(new Date().getFullYear()));
    var list = all.filter(function (h) { return h.date.slice(0, 4) === year; });
    return '<div class="wrap page"><header class="page__head"><h1>' + esc(t('nav.holidays')) + '</h1><p>' + esc(t('hol.intro')) + '</p></header>' +
      (years.length > 1 ? '<div class="filters" role="group" aria-label="' + esc(t('hol.year')) + '">' + years.map(function (y) { return '<a class="filter" href="#/holidays/' + y + '" aria-pressed="' + (y === year) + '">' + y + '</a>'; }).join('') + '</div>' : '') +
      '<div class="list">' + list.map(function (h) {
        return '<div class="item' + (h.hidden ? ' is-past' : '') + '"><span class="item__date">' + esc(shortDate(h.date)) + '</span><span class="item__main"><strong>' + esc(h.name) + '</strong><span class="muted">' + esc(t('hol.kind.' + h.kind) + (h.tentative ? ' · ' + t('hol.tentative') : '') + (h.added ? ' · ' + t('hol.added') : '') + (h.hidden ? ' · ' + t('hol.hiddenTag') : '')) + '</span></span>' +
          (!canEdit() ? '' : h.added ? '<button class="link-btn" type="button" data-act="del-hol" data-key="' + esc(holKey(h)) + '">' + esc(t('off.delete')) + '</button>'
                   : '<button class="link-btn" type="button" data-act="toggle-hol" data-key="' + esc(holKey(h)) + '">' + esc(h.hidden ? t('hol.restore') : t('hol.hide')) + '</button>') + '</div>';
      }).join('') + '</div>' +
      (!canEdit() ? '</div>' : '<h2>' + esc(t('hol.addTitle')) + '</h2><form class="form card" data-form="hol"><div class="field__row">' +
        '<label class="field field--sm"><span class="field__l">' + esc(t('hol.date')) + '</span><input name="date" type="date" required></label>' +
        '<label class="field field--sm"><span class="field__l">' + esc(t('hol.kind')) + '</span><select name="kind">' + ['local', 'special', 'regular'].map(function (k) { return '<option value="' + k + '">' + esc(t('hol.kind.' + k)) + '</option>'; }).join('') + '</select></label></div>' +
        '<label class="field"><span class="field__l">' + esc(t('hol.name')) + '</span><input name="name" type="text" required autocomplete="off"></label>' +
        '<div class="form__acts"><button class="btn btn--solid" type="submit">' + esc(t('hol.add')) + '</button><p class="form__status" role="status" id="hol-status"></p></div></form></div>');
  };

  /* ===================== DUTY GRID (1.8.0) =====================
     rules {confirmed: iso | '', minGap, maxNights, slots: [{id, post, type: 'night'|'day'|'24h', start, end, need, needOff, years: [..]}]}
     duty  {'YYYY-MM': {a: {'<slot id>|<YYYY-MM-DD>': [resident id, ...]}, pub: {at: iso, sum} | null}}     drafts, for people who can edit
     pubs  {'YYYY-MM': the published month document}                                                     what residents read
     Rules only ever warn. They never stop an assignment: the chief resident decides. */
  var DTYPES = ['night', 'day', '24h'], DGROUPS = ['duty', 'opu'];
  /* 1.10.0, from the assistant chief resident's January 2027 sheets: three duty rows a day (different hours on weekends and holidays),
     an OPU calendar on set weekdays, and posts that last a month. A row: {…, group: 'duty'|'opu', startOff, endOff, days: [weekday numbers, empty = every weekday]}.
     rules.posts [{id, name}]. Who has a post is kept with the month's cells: 'p-<post id>|YYYY-MM-01' whole month, 'p-<post id>~a|…-01' 1st to 15th, 'p-<post id>~b|…-16' 16th to the end. */
  var DEF_POSTS = ['Admitting/ACIU', 'FW/Inf/CCU', 'MW/GND/Isol', 'OPU', 'ER/Triage', 'Neuro Referrals', 'Medical Ward/CL/Ward Senior', 'Addiction Referrals/OPU', 'CL/OPU', 'Child/OPU', 'Geria/OPU', 'PMH/SCP/LP/OPU', 'Thursday first call: Admitting', 'Thursday first call: OPU'];
  function slug(v) { return String(v).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 36); }
  function cleanPosts(l) { var seen = {}; return (Array.isArray(l) ? l : DEF_POSTS).map(function (p) { var n = str(typeof p === 'string' ? p : p && p.name, 60).trim(); return { id: slug(n), name: n }; }).filter(function (p) { if (!p.id || seen[p.id]) return false; seen[p.id] = 1; return true; }); }
  function defaultRules() {   // starting values only: every one can be changed on #/rules, and the app says so until they are confirmed
    function duty(id, post, need, years) { return { id: id, post: post, group: 'duty', type: 'night', start: '17:00', end: '08:00', startOff: '08:00', endOff: '08:00', need: need, needOff: 1, years: years, days: [] }; }
    function opu(id, post, years) { return { id: id, post: post, group: 'opu', type: 'day', start: '08:00', end: '17:00', startOff: '08:00', endOff: '17:00', need: 1, needOff: 0, years: years, days: [1, 2, 3, 5] }; }
    return { confirmed: '', minGap: 2, maxNights: 0, posts: cleanPosts(null), slots: [duty('s-jrod1', 'JROD 1', 1, [1, 2]), duty('s-jrod2', 'JROD 2', 0, [1, 2]), duty('s-srod', 'SROD', 1, [2, 3]),
      opu('s-opu-sr', 'Senior Screener', [2, 3]), opu('s-opu-jr', 'Junior Screener', [1, 2, 3]), opu('s-opu-tc', 'Teleconsult', [1, 2, 3])] };
  }
  function int0(v, d, max) { v = parseInt(v, 10); return isNaN(v) || v < 0 ? d : Math.min(v, max); }
  function hm(v, d) { return /^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? v : d; }
  function cleanSlot(s) { var a = hm(s.start, '17:00'), b = hm(s.end, '08:00'); return { id: str(s.id, 40), post: str(s.post, 40).trim(), group: DGROUPS.indexOf(s.group) > -1 ? s.group : 'duty', type: DTYPES.indexOf(s.type) > -1 ? s.type : 'night', start: a, end: b, startOff: hm(s.startOff, a), endOff: hm(s.endOff, b), need: int0(s.need, 1, 20), needOff: int0(s.needOff, 1, 20), years: (Array.isArray(s.years) ? s.years : []).map(Number).filter(Boolean).sort(), days: (Array.isArray(s.days) ? s.days : []).map(Number).filter(function (d) { return d >= 1 && d <= 5; }).sort() }; }
  function cleanRules(r) { return r && typeof r === 'object' && Array.isArray(r.slots) ? { confirmed: str(r.confirmed, 30), minGap: int0(r.minGap, 2, 14), maxNights: int0(r.maxNights, 0, 31), posts: cleanPosts(Array.isArray(r.posts) ? r.posts : null), slots: list0(r.slots).map(cleanSlot).filter(function (s) { return s.id && s.post; }) } : null; }
  function cleanMonth(m) {
    var a = {}, src = (m && m.a) || {}, p = m && m.pub;
    Object.keys(src).sort().forEach(function (k) { var v = Array.isArray(src[k]) ? src[k].filter(function (x) { return typeof x === 'string' && x; }) : []; if (v.length && /\|\d{4}-\d{2}-\d{2}$/.test(k)) a[k] = v; });
    return { a: a, pub: p && p.at ? { at: str(p.at, 30), sum: str(p.sum, 20) } : null };
  }
  function rules() { return cleanRules(store.get('rules', null)) || defaultRules(); }
  function dutyAll() { var d = store.get('duty', null); return d && typeof d === 'object' ? d : {}; }
  function dutyMonth(ym) { return cleanMonth(dutyAll()[ym]); }
  function saveMonth(ym, m) { var d = dutyAll(); m = cleanMonth(m); if (Object.keys(m.a).length || m.pub) d[ym] = m; else delete d[ym]; store.set('duty', d); }
  function cellKey(sid, iso) { return sid + '|' + iso; }
  function cellAt(sid, iso) { return dutyMonth(iso.slice(0, 7)).a[cellKey(sid, iso)] || []; }
  function isNight(s) { return s.type !== 'day'; }   // a 24-hour duty also covers the night
  function isOffDay(iso) { var w = new Date(iso + 'T00:00:00').getDay(); return w === 0 || w === 6 || holidaysOn(iso).length > 0; }
  function needOn(s, iso) { if (isOffDay(iso)) return s.needOff; return s.days.length && s.days.indexOf(new Date(iso + 'T00:00:00').getDay()) < 0 ? 0 : s.need; }
  function slotTimes(s, iso) { return isOffDay(iso) ? { start: s.startOff, end: s.endOff } : { start: s.start, end: s.end }; }
  function timesText(s) { var a = s.start + '–' + s.end, b = s.startOff + '–' + s.endOff; return a === b || !s.needOff ? a : a + ' · ' + t('duty.offDays') + ' ' + b; }
  function isPostKey(k) { return k.slice(0, 2) === 'p-'; }
  function postKey(pid, part, ym) { return 'p-' + pid + (part ? '~' + part : '') + '|' + ym + '-' + (part === 'b' ? '16' : '01'); }
  var PARTS = ['', 'a', 'b'];
  function addDays(iso, n) { var d = new Date(iso + 'T00:00:00'); d.setDate(d.getDate() + n); return isoDate(d); }
  function dayGap(a, b) { return Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / 864e5); }
  function monthDays(ym) { var o = []; for (var d = 1; d <= daysIn(ym); d++) o.push(ym + '-' + pad2(d)); return o; }
  function slotName(s) { return s.post; }
  function nameOf(id) { var r = resident(id); return r ? displayName(r) : t('duty.gone'); }

  /* Everything the checks need for one month, read once. The months before and after count too, so 31 December and 1 January are seen as neighbours. */
  function dutyCtx(ym) {
    var R = rules(), by = {}, sl = {}, m = dutyMonth(ym), off = {};
    R.slots.forEach(function (s) { sl[s.id] = s; });
    [addMonths(ym, -1), ym, addMonths(ym, 1)].forEach(function (x) {
      var a = x === ym ? m.a : dutyMonth(x).a;
      Object.keys(a).forEach(function (k) { var p = k.split('|'), s = sl[p[0]]; if (s) a[k].forEach(function (id) { (by[id] = by[id] || []).push({ slot: s, iso: p[1] }); }); });
    });
    monthDays(ym).forEach(function (d) { off[d] = isOffDay(d); });
    return { ym: ym, rules: R, slots: R.slots, m: m, by: by, off: off };
  }
  /* What is wrong with resident `id` taking slot `s` on `iso`: a list of short sentences, empty when fine. */
  function dutyWarn(c, id, s, iso) {
    var r = resident(id), out = [], nights = 0, near = 0;
    if (!r) return [t('duty.w.gone')];
    if (isChiefOn(r, iso)) out.push(t('duty.w.chief')); else if (!isActiveOn(r, iso)) out.push(t('duty.w.out'));
    unavailOn(iso).filter(function (u) { return u.rid === id; }).slice(0, 1).forEach(function (u) { out.push(tf('duty.w.away', { kind: t('off.kind.' + u.kind).toLowerCase() })); });
    if (!out.length && isNight(s) && unavailOn(addDays(iso, 1)).some(function (u) { return u.rid === id; })) out.push(t('duty.w.awayNext'));
    if (s.years.length && s.years.indexOf(+r.year) < 0) out.push(tf('duty.w.year', { year: yearName(r.year).toLowerCase(), post: s.post }));
    (c.by[id] || []).forEach(function (d) {
      if (d.iso === iso && d.slot.id !== s.id && d.slot.group === s.group) out.push(tf('duty.w.same', { post: d.slot.post }));
      if (!isNight(d.slot)) return;
      if (d.iso.slice(0, 7) === c.ym && !(d.iso === iso && d.slot.id === s.id)) nights++;
      if (isNight(s) && d.iso !== iso) { var g = Math.abs(dayGap(d.iso, iso)); if (!near || g < near) near = g; }
    });
    if (near === 1) out.push(t('duty.w.back')); else if (near && near - 1 < c.rules.minGap) out.push(tf(near === 2 ? 'duty.w.gap1' : 'duty.w.gapN', { n: near - 1, min: c.rules.minGap }));
    if (isNight(s) && c.rules.maxNights && nights + 1 > c.rules.maxNights) out.push(tf('duty.w.max', { n: nights + 1, max: c.rules.maxNights }));
    return out;
  }
  function dutyIssues(c) {
    var out = [], order = {}; c.slots.forEach(function (s, i) { order[s.id] = i; });
    Object.keys(c.m.a).forEach(function (k) {
      var p = k.split('|'), s = c.slots[order[p[0]]]; if (!s) return;
      c.m.a[k].forEach(function (id) { var w = dutyWarn(c, id, s, p[1]); if (w.length) out.push({ slot: s, iso: p[1], id: id, w: w }); });
    });
    return out.sort(function (a, b) { return a.iso < b.iso ? -1 : a.iso > b.iso ? 1 : order[a.slot.id] - order[b.slot.id]; });
  }
  function dutyFill(c) {
    var need = 0, got = 0;
    monthDays(c.ym).forEach(function (d) { c.slots.forEach(function (s) { var n = needOn(s, d); need += n; got += Math.min(n, (c.m.a[cellKey(s.id, d)] || []).length); }); });
    return { need: need, got: got };
  }
  function tallyRows(ids, list) {   // list: [{id, slot, iso}]
    var T = {}; ids.forEach(function (id) { T[id] = { id: id, all: 0, wknd: 0, hol: 0, opu: 0 }; });
    list.forEach(function (x) {
      var r = T[x.id]; if (!r) return; var w = new Date(x.iso + 'T00:00:00').getDay();
      if (x.slot.group === 'opu') { r.opu++; return; }
      r.all++; if (w === 0 || w === 6) r.wknd++; if (holidaysOn(x.iso).length) r.hol++;
    });
    return ids.map(function (id) { return T[id]; });
  }

  /* One shape for both readers and editors: slots, cells, names. */
  function gridModel(ym) {
    if (canEdit()) {
      var c = dutyCtx(ym), bad = {}, iss = dutyIssues(c);
      iss.forEach(function (x) { bad[cellKey(x.slot.id, x.iso) + '|' + x.id] = x.w; });
      return { edit: true, ctx: c, slots: c.slots, a: c.m.a, bad: bad, issues: iss, name: nameOf, need: needOn, posts: c.rules.posts };
    }
    var doc = (store.get('pubs', null) || {})[ym]; if (!doc) return null;
    var a = {}, n = {};
    list0(doc.people).forEach(function (p) { n[p.key] = str(p.short || p.name, 60); });
    var posts = [], pseen = {};
    list0(doc.shifts).forEach(function (x) { if (!Array.isArray(x.who)) return; a[cellKey(x.slot, x.date)] = x.who; if (x.type === 'post') { var pid = String(x.slot).slice(2).split('~')[0]; if (!pseen[pid]) { pseen[pid] = 1; posts.push({ id: pid, name: str(x.post, 60) }); } } });
    return { edit: false, doc: doc, posts: posts, slots: list0(doc.slots).map(cleanSlot), a: a, bad: {}, issues: [], name: function (id) { return n[id] || '?'; }, need: function () { return 0; } };
  }
  function cellHTML(g, s, d, chip) {
    var who = g.a[cellKey(s.id, d)] || [], need = g.need(s, d), warned = false;
    var names = who.map(function (id) { var w = g.bad[cellKey(s.id, d) + '|' + id]; if (w) warned = true; return '<span class="dn' + (w ? ' is-warn' : '') + '">' + (w ? '<span aria-hidden="true">! </span>' : '') + esc(g.name(id)) + '</span>'; }).join('');
    var open = Math.max(0, need - who.length), label = slotName(s) + ', ' + shortDate(d) + ': ' + (who.length ? who.map(g.name).join(', ') : t('duty.nobody')) + (warned ? '. ' + t('duty.hasWarn') : '') + (open ? '. ' + tf('duty.openN', { n: open }) : '');
    if (chip && !need && !who.length && s.group === 'opu') return '';
    var inner = (chip ? '<span class="dslot">' + esc(slotName(s)) + '</span>' : '') + names + (open ? '<span class="dopen" aria-hidden="true">' + (g.edit ? '+' : '–') + (open > 1 ? open : '') + '</span>' : '');
    if (!g.edit) return chip ? (who.length ? '<span class="dcell">' + inner + '</span>' : '') : '<span class="dcell">' + inner + '</span>';
    return '<button type="button" class="dcell' + (open ? ' is-open' : '') + (warned ? ' is-warn' : '') + (!need && !who.length ? ' is-none' : '') + '" data-duty="' + esc(cellKey(s.id, d)) + '" aria-label="' + esc(label) + '">' + (inner || '<span aria-hidden="true">·</span>') + '</button>';
  }
  function gridTable(g, ym, group) {
    var days = monthDays(ym), slots = g.slots.filter(function (s) { return s.group === group; });
    if (!slots.length) return '';
    if (group === 'opu') days = days.filter(function (d) { return !isOffDay(d) || slots.some(function (s) { return (g.a[cellKey(s.id, d)] || []).length; }); });
    return (group === 'opu' ? '<h2 class="dgrid-h">' + esc(t('duty.g.opu')) + '</h2>' : '') + '<div class="dgrid table-wrap"' + (group === 'duty' ? ' id="dgrid"' : '') + ' tabindex="0" role="region" aria-label="' + esc(t('duty.g.' + group) + ', ' + monthLabel(ym)) + '"><table><thead><tr><th scope="col">' + esc(t('duty.wkDuty')) + '</th>' +
      days.map(function (d) { var o = isOffDay(d), h = holidaysOn(d)[0]; return '<th scope="col" class="' + (h ? 'is-holiday' : o ? 'is-weekend' : '') + '"' + (h ? ' title="' + esc(h.name) + '"' : '') + '><span>' + WD[new Date(d + 'T00:00:00').getDay()] + '</span> ' + (+d.slice(8)) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      slots.map(function (s) { return '<tr><th scope="row"><strong>' + esc(slotName(s)) + '</strong><span class="muted">' + esc(timesText(s)) + '</span></th>' + days.map(function (d) { return '<td class="' + (isOffDay(d) ? 'is-off' : '') + '">' + cellHTML(g, s, d) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
  }
  function tallyTable(g, ym) {
    var sl = {}, list = [], ids; g.slots.forEach(function (s) { sl[s.id] = s; });
    Object.keys(g.a).forEach(function (k) { var p = k.split('|'); if (sl[p[0]]) g.a[k].forEach(function (id) { list.push({ id: id, slot: sl[p[0]], iso: p[1] }); }); });
    if (g.edit) ids = poolFor(ym).sort(byYearThenName).map(function (r) { return r.id; });
    else { var seen = {}; list.forEach(function (x) { seen[x.id] = 1; }); ids = Object.keys(seen).sort(function (a, b) { return g.name(a).localeCompare(g.name(b)); }); }
    if (!ids.length) return '';
    return '<h2>' + esc(t('duty.tally')) + '</h2><p class="muted">' + esc(t('duty.tallyText')) + '</p><div class="table-wrap dtally"><table><thead><tr>' + ['name', 'all', 'wknd', 'hol', 'opu'].map(function (k) { return '<th scope="col">' + esc(t('duty.c.' + k)) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      tallyRows(ids, list).map(function (r) { return '<tr><th scope="row">' + esc(g.name(r.id)) + '</th>' + ['all', 'wknd', 'hol', 'opu'].map(function (k) { return '<td>' + r[k] + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
  }
  /* The part of the month page above the calendar. */
  function dutyTop(g, ym) {
    if (!g) return '<div class="callout callout--wait"><p class="callout__title">' + esc(t('duty.notYetH')) + '</p>' + esc(t('duty.notYet')) + '</div>';
    if (!g.edit) return '<p class="muted">' + esc(tf('duty.pubOn', { when: fmtWhen(g.doc.published) })) + '</p>' + (g.doc.note ? '<div class="callout">' + esc(g.doc.note) + '</div>' : '') + gridTable(g, ym, 'duty') + gridTable(g, ym, 'opu');
    if (!roster().length) return '<div class="callout callout--wait"><p class="callout__title">' + esc(t('roster.emptyTitle')) + '</p><a href="#/roster">' + esc(t('nav.roster')) + '</a></div>';
    var f = dutyFill(g.ctx), pub = g.ctx.m.pub, changed = pub && pub.sum !== pubSum(ym), c = cst();
    return (g.ctx.rules.confirmed ? '' : '<div class="callout callout--wait"><p class="callout__title">' + esc(t('duty.draftRulesH')) + '</p>' + esc(t('duty.draftRules')) + ' <a href="#/rules">' + esc(t('duty.openRules')) + '</a></div>') +
      (isSynced() && c.planErr ? '<div class="callout callout--caution"><p class="callout__title">' + esc(t('duty.planErrH')) + '</p>' + esc(t('duty.planErr')) + '</div>' : '') +
      '<p class="dstat"><strong>' + esc(tf('duty.filled', { got: f.got, need: f.need })) + '</strong> · ' + esc(tf(g.issues.length === 1 ? 'duty.warn1' : 'duty.warnN', { n: g.issues.length })) + '</p>' + draftBar(g, ym, f) +
      gridTable(g, ym, 'duty') + gridTable(g, ym, 'opu') +
      (g.issues.length ? '<details class="dissues" id="dissues"><summary>' + esc(tf(g.issues.length === 1 ? 'duty.warn1' : 'duty.warnN', { n: g.issues.length })) + '</summary><div class="list">' + g.issues.map(function (x) { return '<button type="button" class="item" data-duty="' + esc(cellKey(x.slot.id, x.iso)) + '"><span class="item__main"><strong>' + esc(shortDate(x.iso) + ' · ' + slotName(x.slot) + ' · ' + nameOf(x.id)) + '</strong><span class="muted">' + esc(x.w.join(' ')) + '</span></span></button>'; }).join('') + '</div></details>' : '') +
      '<div class="form__acts dpub">' + (isSynced() ? '<button type="button" class="btn btn--solid" id="d-pub"' + (c.planErr ? ' disabled' : '') + '>' + esc(tf(pub ? 'duty.pubAgain' : 'duty.publish', { month: monthLabel(ym) })) + '</button>' + (pub ? '<button type="button" class="btn" id="d-unpub">' + esc(t('duty.unpublish')) + '</button>' : '') + '<span class="muted">' + esc(pub ? tf(changed ? 'duty.pubOld' : 'duty.pubOn', { when: fmtWhen(pub.at) }) : t('duty.pubNo')) + '</span>'
        : '<span class="muted">' + esc(t('duty.pubNeed')) + ' <a href="#/sync">' + esc(t('nav.sync')) + '</a></span>') + '<p class="form__status" role="status" id="d-status"></p></div>';
  }

  /* The published copy: names, year levels and duties. No emails, notes, reasons or warnings. */
  function pubDoc(ym) {
    var c = dutyCtx(ym), used = {}, shifts = [];
    monthDays(ym).forEach(function (d) { c.slots.forEach(function (s) {
      var who = (c.m.a[cellKey(s.id, d)] || []).filter(resident); if (!who.length) return;
      who.forEach(function (id) { used[id] = 1; });
      var tm = slotTimes(s, d); shifts.push({ date: d, slot: s.id, post: s.post, type: s.type, start: tm.start, end: tm.end, who: who });
    }); });
    c.rules.posts.forEach(function (p) { PARTS.forEach(function (part) {
      var k = postKey(p.id, part, ym), who = (c.m.a[k] || []).filter(resident); if (!who.length) return;
      who.forEach(function (id) { used[id] = 1; });
      shifts.push({ date: k.split('|')[1], slot: k.split('|')[0], post: p.name, type: 'post', start: '', end: '', who: who });
    }); });
    return { v: 1, month: ym, note: '', slots: c.slots, shifts: shifts, people: roster().filter(function (r) { return used[r.id]; }).map(function (r) { return { key: r.id, name: r.name, short: displayName(r), year: +r.year || 1 }; }) };
  }
  function pubSum(ym) { var s = JSON.stringify(pubDoc(ym)), h = 5381; for (var i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return h.toString(36); }

  /* ---- Auto-draft (1.9.0): fills the open duties only. It never breaks a rule: a duty nobody can take without a warning stays open for the chief resident. ---- */
  var draftUndo = null;   // {ym, a}: the month as it was before the last auto-draft or clear; gone after a reload
  function autoPlan(ym, byDate) {   // one attempt; nothing is saved
    var c = dutyCtx(ym), pool = shuffle(poolFor(ym)), jobs = [], mine = [], n = {}, added = 0, left = 0, lo = [99, 99], hi = [0, 0];
    pool.forEach(function (r) { n[r.id] = { all: 0, off: 0, opu: 0, post: {} }; });
    function count(id, s, d) { var x = n[id]; if (!x) return; if (s.group === 'opu') { x.opu++; x.post[s.post] = (x.post[s.post] || 0) + 1; return; } x.all++; if (c.off[d]) x.off++; x.post[s.post] = (x.post[s.post] || 0) + 1; }
    Object.keys(c.by).forEach(function (id) { c.by[id].forEach(function (x) { if (x.iso.slice(0, 7) === ym) count(id, x.slot, x.iso); }); });
    monthDays(ym).forEach(function (d) { c.slots.forEach(function (s) { for (var i = (c.m.a[cellKey(s.id, d)] || []).length, need = needOn(s, d); i < need; i++) jobs.push({ s: s, d: d, off: c.off[d] ? 1 : 0, lim: s.years.length || 99 }); }); });
    // either day by day, or weekends and holidays first; within a day, the rows fewer year levels can take come first
    jobs.sort(function (a, b) { return (byDate ? 0 : b.off - a.off) || (a.d < b.d ? -1 : a.d > b.d ? 1 : 0) || (a.lim - b.lim); });
    jobs.forEach(function (j) {
      var key = cellKey(j.s.id, j.d), on = c.m.a[key] || (c.m.a[key] = []), best = null, bs = null;
      pool.forEach(function (r) {
        if (on.indexOf(r.id) > -1 || dutyWarn(c, r.id, j.s, j.d).length) return;
        var near = 99; (c.by[r.id] || []).forEach(function (x) { if (x.slot.group === j.s.group) near = Math.min(near, Math.abs(dayGap(x.iso, j.d))); });
        var sc = j.s.group === 'opu' ? [n[r.id].opu, n[r.id].post[j.s.post] || 0, -near, 0] : [j.off ? n[r.id].off : 0, n[r.id].all, n[r.id].post[j.s.post] || 0, -near];
        for (var i = 0; i < sc.length; i++) { if (!bs || sc[i] < bs[i]) { best = r; bs = sc; return; } if (sc[i] > bs[i]) return; }
      });
      if (!best) { left++; if (!on.length) delete c.m.a[key]; return; }
      on.push(best.id); (c.by[best.id] = c.by[best.id] || []).push({ slot: j.s, iso: j.d }); count(best.id, j.s, j.d); added++; if (j.s.group === 'duty') mine.push({ id: best.id, s: j.s, d: j.d });
    });
    // even out weekends and holidays: whoever has the most swaps one with a weekday duty of someone who has two fewer, when neither swap breaks a rule
    function drop(x) { var l = c.m.a[cellKey(x.s.id, x.d)], k = n[x.id]; l.splice(l.indexOf(x.id), 1); c.by[x.id] = c.by[x.id].filter(function (y) { return !(y.iso === x.d && y.slot.id === x.s.id); }); k.all--; if (c.off[x.d]) k.off--; k.post[x.s.post]--; }
    function put(x, id) { x.id = id; c.m.a[cellKey(x.s.id, x.d)].push(id); c.by[id].push({ slot: x.s, iso: x.d }); count(id, x.s, x.d); }
    for (var pass = 0, moved = true; moved && pass < 300; pass++) {
      var ids = pool.map(function (r) { return r.id; }).sort(function (a, b) { return n[b].off - n[a].off; });
      moved = ids.some(function (H) { return ids.slice().reverse().some(function (L) {
        if (n[H].off - n[L].off < 2) return false;
        return mine.filter(function (x) { return x.id === H && c.off[x.d]; }).some(function (x) { return mine.filter(function (y) { return y.id === L && !c.off[y.d]; }).some(function (y) {
          drop(x); drop(y);
          if (!dutyWarn(c, L, x.s, x.d).length && !dutyWarn(c, H, y.s, y.d).length) { put(x, L); put(y, H); return true; }
          put(x, H); put(y, L); return false;
        }); });
      }); });
    }
    pool.forEach(function (r) { var x = n[r.id]; lo = [Math.min(lo[0], x.all), Math.min(lo[1], x.off)]; hi = [Math.max(hi[0], x.all), Math.max(hi[1], x.off)]; });
    return { m: c.m, added: added, left: left, uneven: (hi[0] - lo[0]) + (hi[1] - lo[1]) };
  }
  function autoDraft(ym) {   // several attempts in two orders; the one with the fewest open duties wins, then the most even one
    var best = null;
    for (var i = 0; i < 16; i++) { var p = autoPlan(ym, i % 2 === 1); if (!best || p.left < best.left || (p.left === best.left && p.uneven < best.uneven)) best = p; if (!p.added) break; }
    if (best.added) { draftUndo = { ym: ym, a: dutyMonth(ym).a }; saveMonth(ym, best.m); }
    return { added: best.added, left: best.left };
  }
  function draftBar(g, ym, f) {
    var any = Object.keys(g.a).some(function (k) { return !isExtraKey(k); });
    return '<div class="form__acts ddraft"><button type="button" class="btn btn--solid" id="d-auto"' + (f.got < f.need ? '' : ' disabled') + '>' + esc(t('duty.auto')) + '</button>' +
      (draftUndo && draftUndo.ym === ym ? '<button type="button" class="btn" id="d-undo">' + esc(t('duty.undo')) + '</button>' : '') +
      (any ? '<button type="button" class="btn" id="d-clear">' + esc(t('duty.clear')) + '</button>' : '') +
      '<a class="btn" href="#/import/' + ym + '">' + esc(t('imp.open')) + '</a><a class="btn" href="#/form/' + ym + '">' + esc(t('form.open')) + '</a>' +
      '<p class="form__status" role="status" id="d-astatus"></p></div>';
  }

  /* ---- Outputs (1.9.0): by-resident table, print, text for Viber, calendar file. They read the same model as the grid, so editors get the draft and residents the published month. ---- */
  var shareWho = '';   // '' = everyone
  function gridShifts(g, ym) {   // [{d, s, who:[ids]}] in date order, then row order
    var out = [];
    monthDays(ym).forEach(function (d) { g.slots.forEach(function (s) { var who = g.a[cellKey(s.id, d)] || []; if (who.length) out.push({ d: d, s: s, who: who }); }); });
    return out;
  }
  function gridPeople(g, ym) {
    var seen = {}, ids;
    gridShifts(g, ym).forEach(function (x) { x.who.forEach(function (id) { seen[id] = 1; }); });
    if (g.edit) ids = poolFor(ym).sort(byYearThenName).map(function (r) { return r.id; }).concat(Object.keys(seen).filter(function (id) { return !poolFor(ym).some(function (r) { return r.id === id; }); }));
    else ids = Object.keys(seen).sort(function (a, b) { return g.name(a).localeCompare(g.name(b)); });
    return ids;
  }
  function slotHours(s, d) { var tm = slotTimes(s, d), a = tm.start.split(':'), b = tm.end.split(':'), m = (+b[0] * 60 + +b[1]) - (+a[0] * 60 + +a[1]); if (m <= 0) m += 1440; if (s.type === '24h') m = 1440; return Math.round(m / 6) / 10; }
  function abbr(post) { return post.split(/[\s/:]+/).filter(Boolean).map(function (w) { return /^\d+$/.test(w) ? w : w.charAt(0).toUpperCase(); }).join(''); }
  /* Posts of the month: [{post, list: [{id, part}]}], only posts somebody has (editors see every post). */
  function postRows(g, ym) {
    return (g.posts || []).map(function (p) { var list = []; PARTS.forEach(function (part) { (g.a[postKey(p.id, part, ym)] || []).forEach(function (id) { list.push({ id: id, part: part }); }); }); return { post: p, list: list }; }).filter(function (x) { return g.edit || x.list.length; });
  }
  function partText(part, ym) { return part === 'a' ? '1–15' : part === 'b' ? '16–' + daysIn(ym) : ''; }
  function postsBox(g, ym) {
    var rows = postRows(g, ym); if (!rows.length) return '';
    return '<section class="dposts"><h2>' + esc(t('duty.postsH')) + '</h2><p class="muted dposts-h">' + esc(t(g.edit ? 'duty.postsEdit' : 'duty.postsText')) + '</p><div class="dposts__list">' + rows.map(function (x) {
      var names = x.list.map(function (e) { return esc(g.name(e.id)) + (e.part ? ' <span class="muted">(' + esc(partText(e.part, ym)) + ')</span>' : ''); }).join(', ') || '<span class="muted">–</span>';
      return g.edit ? '<button type="button" class="item dpost' + (x.list.length ? '' : ' is-empty') + '" data-post="' + esc(x.post.id) + '"><span class="item__main"><strong>' + esc(x.post.name) + '</strong><span>' + names + '</span></span></button>' : '<div class="item dpost"><span class="item__main"><strong>' + esc(x.post.name) + '</strong><span>' + names + '</span></span></div>';
    }).join('') + '</div></section>';
  }
  /* The month laid out like the sheet posted in the group chats: one block per week, Monday first, one line per duty row. */
  function weekTable(g, ym, group) {
    var slots = g.slots.filter(function (s) { return s.group === group; }), cols = group === 'opu' ? [1, 2, 3, 4, 5] : [1, 2, 3, 4, 5, 6, 0], first = new Date(ym + '-01T00:00:00'), weeks = [], out = '';
    if (!slots.length || !slots.some(function (s) { return monthDays(ym).some(function (d) { return (g.a[cellKey(s.id, d)] || []).length; }); })) return '';
    for (var d = 1 - ((first.getDay() + 6) % 7); d <= daysIn(ym); d += 7) weeks.push(d);
    weeks.forEach(function (w0) {
      var days = cols.map(function (c, i) { var n = w0 + (c === 0 ? 6 : c - 1); return n >= 1 && n <= daysIn(ym) ? ym + '-' + pad2(n) : ''; });
      if (!days.some(Boolean)) return;
      out += '<tr class="wk__dates"><th></th>' + days.map(function (d) { var h = d && holidaysOn(d)[0]; return '<th class="' + (d && isOffDay(d) ? 'is-off' : '') + '">' + (d ? +d.slice(8) + (h ? ' <span>' + esc(h.name) + '</span>' : '') : '') + '</th>'; }).join('') + '</tr>' +
        slots.map(function (s) { return '<tr><th scope="row">' + esc(slotName(s)) + '</th>' + days.map(function (d) { return '<td class="' + (d && isOffDay(d) ? 'is-off' : '') + '">' + (d ? (g.a[cellKey(s.id, d)] || []).map(function (id) { return esc(g.name(id)); }).join('<br>') : '') + '</td>'; }).join('') + '</tr>'; }).join('');
    });
    var hrs = group === 'duty' && slots[0] ? ' · ' + timesText(slots[0]) : '';
    return '<div class="wk table-wrap"><table><caption>' + esc(t('duty.g.' + group) + ', ' + monthLabel(ym) + hrs) + '</caption><thead><tr><th scope="col">' + esc(t('duty.wkDuty')) + '</th>' + cols.map(function (c) { return '<th scope="col">' + esc(t('duty.wd' + c)) + '</th>'; }).join('') + '</tr></thead><tbody>' + out + '</tbody></table></div>';
  }
  function calendarBox(g, ym) { var a = weekTable(g, ym, 'duty'), b = weekTable(g, ym, 'opu'); return a || b ? '<section class="dwk"><h2>' + esc(t('duty.wkH')) + '</h2><p class="muted dwk-h">' + esc(t('duty.wkText')) + '</p>' + a + b + '</section>' : ''; }
  function whoTable(g, ym) {
    var days = monthDays(ym), ids = gridPeople(g, ym), by = {};
    if (!ids.length || !gridShifts(g, ym).length) return '';
    var codes = g.slots.map(function (s) { return abbr(s.post) + ' = ' + s.post; }).join(' · ');
    gridShifts(g, ym).forEach(function (x) { x.who.forEach(function (id) { var k = id + '|' + x.d; (by[k] = by[k] || []).push(x.s); }); });
    return '<h2>' + esc(t('duty.whoH')) + '</h2><p class="muted dwho-h">' + esc(t('duty.whoText')) + ' ' + codes + '</p><div class="dwho table-wrap" tabindex="0" role="region" aria-label="' + esc(t('duty.whoH')) + '"><table><thead><tr><th scope="col">' + esc(t('duty.c.name')) + '</th>' +
      days.map(function (d) { var h = holidaysOn(d)[0]; return '<th scope="col" class="' + (h ? 'is-holiday' : isOffDay(d) ? 'is-weekend' : '') + '"><span>' + WD[new Date(d + 'T00:00:00').getDay()].slice(0, 2) + '</span>' + (+d.slice(8)) + '</th>'; }).join('') + '<th scope="col">' + esc(t('duty.c.all')) + '</th><th scope="col">' + esc(t('duty.c.hours')) + '</th></tr></thead><tbody>' +
      ids.map(function (id) {
        var n = 0, hrs = 0;
        return '<tr><th scope="row">' + esc(g.name(id)) + '</th>' + days.map(function (d) { var l = by[id + '|' + d] || []; l.forEach(function (s) { if (s.group === 'duty') { n++; hrs += slotHours(s, d); } }); return '<td class="' + (isOffDay(d) ? 'is-off' : '') + (l.length ? ' is-on' : '') + '">' + esc(l.map(function (s) { return abbr(s.post); }).join(' ')) + '</td>'; }).join('') + '<td>' + n + '</td><td>' + Math.round(hrs) + '</td></tr>';
      }).join('') + '</tbody></table></div>';
  }
  function shareText(g, ym, who) {
    var out = [(who ? tf('duty.txtMine', { name: g.name(who), month: monthLabel(ym) }) : tf('duty.txtAll', { month: monthLabel(ym) })).toUpperCase()], last = '', line = [];
    function flush() { if (last) out.push('*' + shortDate(last) + (holidaysOn(last)[0] ? ' (' + holidaysOn(last)[0].name + ')' : '') + '*' + (who ? ' ' : '\n') + line.join(who ? ', ' : '\n')); line = []; }
    gridShifts(g, ym).forEach(function (x) {
      if (who && x.who.indexOf(who) < 0) return;
      if (x.d !== last) { flush(); last = x.d; }
      var tm = slotTimes(x.s, x.d); line.push(who ? slotName(x.s) + ' ' + tm.start + '–' + tm.end : slotName(x.s) + ': ' + x.who.map(g.name).join(', '));
    });
    flush();
    if (out.length === 1) out.push(t('duty.txtNone'));
    var posts = postRows(g, ym).map(function (x) { var l = x.list.filter(function (e) { return !who || e.id === who; }); return l.length ? x.post.name + (who ? '' : ': ') + l.map(function (e) { return (who ? '' : g.name(e.id)) + (e.part ? ' (' + partText(e.part, ym) + ')' : ''); }).join(', ') : ''; }).filter(Boolean);
    if (posts.length) out.push('*' + t('duty.postsH') + '*\n' + posts.join('\n'));
    return out.join(who ? '\n' : '\n\n');
  }
  function icsEsc(v) { return String(v).replace(/\\/g, '\\\\').replace(/[,;]/g, '\\$&').replace(/\r?\n/g, '\\n'); }
  function icsTime(iso, hm, plus) {   // hospital time is UTC+8 all year, so the file carries UTC and every phone shows it right
    var p = iso.split('-'), h = hm.split(':'), d = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2] + (plus || 0), +h[0] - 8, +h[1]));
    return d.getUTCFullYear() + pad2(d.getUTCMonth() + 1) + pad2(d.getUTCDate()) + 'T' + pad2(d.getUTCHours()) + pad2(d.getUTCMinutes()) + '00Z';
  }
  function shareIcs(g, ym, who) {
    var L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//isaymotion//DutySched//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:' + icsEsc(tf('duty.txtAll', { month: monthLabel(ym) }))], stamp = icsTime(today(), '08:00');
    gridShifts(g, ym).forEach(function (x) {
      if (who && x.who.indexOf(who) < 0) return;
      var tm = slotTimes(x.s, x.d), next = x.s.type === '24h' || tm.end <= tm.start ? 1 : 0;
      L.push('BEGIN:VEVENT', 'UID:' + x.d + '-' + x.s.id + '-' + (who || 'all') + '@dutysched', 'DTSTAMP:' + stamp, 'DTSTART:' + icsTime(x.d, tm.start), 'DTEND:' + icsTime(x.d, tm.end, next),
        'SUMMARY:' + icsEsc(tf('duty.icsSum', { post: slotName(x.s) }) + (who ? '' : ': ' + x.who.map(g.name).join(', '))), 'DESCRIPTION:' + icsEsc(x.who.map(g.name).join(', ')), 'END:VEVENT');
    });
    L.push('END:VCALENDAR');
    return L.join('\r\n') + '\r\n';
  }
  function saveFile(text, name, type, statusId) {   // installed phone apps cannot always download; the share sheet can
    var standalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone, file = null;
    try { file = new File([text], name, { type: type }); } catch (e) {}
    if (standalone && file && navigator.canShare && navigator.canShare({ files: [file] })) { navigator.share({ files: [file] }).then(function () { say(statusId, t('duty.fileShared')); }, function () {}); return; }
    var url = URL.createObjectURL(new Blob([text], { type: type })), a = document.createElement('a');
    a.href = url; a.download = name; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000); say(statusId, tf('duty.fileSaved', { name: name }));
  }
  function shareBox(g, ym) {
    var ids = gridPeople(g, ym);
    if (!gridShifts(g, ym).length) return '';
    if (ids.indexOf(shareWho) < 0) shareWho = '';
    return '<section class="dshare card" id="dshare"><h2>' + esc(t('duty.shareH')) + '</h2><p class="muted">' + esc(t(g.edit ? 'duty.shareDraft' : 'duty.shareText')) + '</p>' +
      '<label class="field"><span class="field__l">' + esc(t('duty.shareWho')) + '</span><select id="d-who"><option value="">' + esc(t('duty.everyone')) + '</option>' + ids.map(function (id) { return '<option value="' + esc(id) + '"' + (id === shareWho ? ' selected' : '') + '>' + esc(g.name(id)) + '</option>'; }).join('') + '</select></label>' +
      '<textarea id="d-text" class="dshare__text" rows="7" readonly aria-label="' + esc(t('duty.textL')) + '">' + esc(shareText(g, ym, shareWho)) + '</textarea>' +
      '<div class="form__acts"><button type="button" class="btn btn--solid" id="d-copy">' + esc(t('duty.copy')) + '</button><button type="button" class="btn" id="d-ics">' + esc(t('duty.ics')) + '</button><button type="button" class="btn" id="d-print">' + esc(t('duty.print')) + '</button><p class="form__status" role="status" id="d-sstatus"></p></div></section>';
  }

  /* ---- Assign sheet: one duty, everyone in the pool, the best choices first ---- */
  var dutyDlg = null;
  function closeDuty() { if (dutyDlg) { var d = dutyDlg; dutyDlg = null; if (d.close) d.close(); d.remove(); } }
  window.addEventListener('hashchange', closeDuty);
  function openDuty(key) {
    var p = key.split('|'), iso = p[1], s = rules().slots.filter(function (x) { return x.id === p[0]; })[0]; if (!s || !canEdit()) return;
    closeDuty();
    var dlg = dutyDlg = document.createElement('dialog'); dlg.className = 'ddlg'; dlg.setAttribute('aria-labelledby', 'ddlg-h'); document.body.appendChild(dlg);
    function paint() {
      var ym = iso.slice(0, 7), c = dutyCtx(ym), on = c.m.a[key] || [], top = dlg.querySelector('.ddlg__list'), y = top ? top.scrollTop : 0, focus = document.activeElement && document.activeElement.getAttribute('data-who');
      var people = roster().filter(function (r) { return on.indexOf(r.id) > -1 || (isActiveOn(r, iso) && !isChiefOn(r, iso)); }).map(function (r) {
        var mine = (c.by[r.id] || []).filter(function (d) { return d.iso.slice(0, 7) === ym; });
        return { r: r, on: on.indexOf(r.id) > -1, w: dutyWarn(c, r.id, s, iso), n: mine.length, nights: mine.filter(function (d) { return isNight(d.slot); }).length };
      });
      on.filter(function (id) { return !resident(id); }).forEach(function (id) { people.push({ r: { id: id, name: t('duty.gone'), year: 0 }, on: true, w: [t('duty.w.gone')], n: 0, nights: 0 }); });
      if (!dlg._order) { people.sort(function (a, b) { return (b.on - a.on) || ((a.w.length ? 1 : 0) - (b.w.length ? 1 : 0)) || (a.nights - b.nights) || (a.n - b.n) || a.r.name.localeCompare(b.r.name); }); dlg._order = people.map(function (x) { return x.r.id; }); }
      else people.sort(function (a, b) { return dlg._order.indexOf(a.r.id) - dlg._order.indexOf(b.r.id); });   // rows stay put while you tap
      var need = needOn(s, iso), h = holidaysOn(iso)[0];
      dlg.innerHTML = '<div class="ddlg__head"><div><h2 id="ddlg-h">' + esc(slotName(s) + ' · ' + shortDate(iso)) + '</h2><p class="muted">' + esc(slotTimes(s, iso).start + '–' + slotTimes(s, iso).end + ' · ' + tf('duty.needs', { got: on.length, need: need }) + (h ? ' · ' + h.name : '')) + '</p></div><button type="button" class="btn sheet__done" data-close>' + esc(t('duty.done')) + '</button></div><div class="ddlg__list">' +
        people.map(function (x) { return '<button type="button" class="item" data-who="' + esc(x.r.id) + '" aria-pressed="' + x.on + '"><span class="dtick" aria-hidden="true">' + (x.on ? '✓' : '') + '</span><span class="item__main"><strong>' + esc(x.r.id && resident(x.r.id) ? displayName(x.r) : x.r.name) + '</strong><span class="muted">' + esc((x.r.year ? yearName(x.r.year) + ' · ' : '') + tf('duty.count', { n: x.n, nights: x.nights })) + '</span>' + (x.w.length ? '<span class="dw">' + esc(x.w.join(' ')) + '</span>' : '') + '</span></button>'; }).join('') + '</div>';
      dlg.querySelector('.ddlg__list').scrollTop = y;
      if (focus) { var f = Array.prototype.filter.call(dlg.querySelectorAll('[data-who]'), function (b) { return b.getAttribute('data-who') === focus; })[0]; if (f) f.focus(); }
    }
    dlg.addEventListener('click', function (e) {
      if (e.target === dlg || (e.target.closest && e.target.closest('[data-close]'))) { closeDuty(); return; }
      var b = e.target.closest && e.target.closest('[data-who]'); if (!b) return;
      var id = b.getAttribute('data-who'), ym = iso.slice(0, 7), m = dutyMonth(ym), l = (m.a[key] || []).slice(), at = l.indexOf(id);
      if (at > -1) l.splice(at, 1); else l.push(id);
      m.a[key] = l; saveMonth(ym, m); paint(); redrawMonth();
    });
    dlg.addEventListener('close', function () { if (dutyDlg === dlg) dutyDlg = null; dlg.remove(); var c = Array.prototype.filter.call(main.querySelectorAll('[data-duty]'), function (b) { return b.getAttribute('data-duty') === key && b.offsetParent; })[0]; if (c) c.focus({ preventScroll: true }); });
    paint(); if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
  }
  function openPost(pid, ym) {   // tap a name to go round: whole month, 1st to 15th, 16th to the end, off
    var p = rules().posts.filter(function (x) { return x.id === pid; })[0]; if (!p || !canEdit()) return;
    closeDuty();
    var dlg = dutyDlg = document.createElement('dialog'); dlg.className = 'ddlg'; dlg.setAttribute('aria-labelledby', 'ddlg-h'); document.body.appendChild(dlg);
    function state(m, id) { for (var i = 0; i < PARTS.length; i++) if ((m.a[postKey(pid, PARTS[i], ym)] || []).indexOf(id) > -1) return i; return -1; }
    function paint() {
      var m = dutyMonth(ym), top = dlg.querySelector('.ddlg__list'), y = top ? top.scrollTop : 0, focus = document.activeElement && document.activeElement.getAttribute('data-pwho');
      dlg.innerHTML = '<div class="ddlg__head"><div><h2 id="ddlg-h">' + esc(p.name + ' · ' + monthLabel(ym)) + '</h2><p class="muted">' + esc(t('duty.postTap')) + '</p></div><button type="button" class="btn sheet__done" data-close>' + esc(t('duty.done')) + '</button></div><div class="ddlg__list">' +
        roster().filter(function (r) { return state(m, r.id) > -1 || monthStatus(r, ym) !== 'out'; }).sort(byYearThenName).map(function (r) { var st = state(m, r.id); return '<button type="button" class="item" data-pwho="' + esc(r.id) + '" aria-pressed="' + (st > -1) + '"><span class="dtick" aria-hidden="true">' + (st > -1 ? '✓' : '') + '</span><span class="item__main"><strong>' + esc(displayName(r)) + '</strong><span class="muted">' + esc(yearName(r.year) + (st > -1 ? ' · ' + (partText(PARTS[st], ym) || t('duty.postAll')) : '')) + '</span></span></button>'; }).join('') + '</div>';
      dlg.querySelector('.ddlg__list').scrollTop = y;
      if (focus) { var f = Array.prototype.filter.call(dlg.querySelectorAll('[data-pwho]'), function (b) { return b.getAttribute('data-pwho') === focus; })[0]; if (f) f.focus(); }
    }
    dlg.addEventListener('click', function (e) {
      if (e.target === dlg || (e.target.closest && e.target.closest('[data-close]'))) { closeDuty(); return; }
      var b = e.target.closest && e.target.closest('[data-pwho]'); if (!b) return;
      var id = b.getAttribute('data-pwho'), m = dutyMonth(ym), st = state(m, id), k;
      if (st > -1) { k = postKey(pid, PARTS[st], ym); m.a[k] = m.a[k].filter(function (x) { return x !== id; }); }
      if (st + 1 < PARTS.length) { k = postKey(pid, PARTS[st + 1], ym); m.a[k] = (m.a[k] || []).concat([id]); }
      saveMonth(ym, m); paint(); redrawMonth();
    });
    dlg.addEventListener('close', function () { if (dutyDlg === dlg) dutyDlg = null; dlg.remove(); });
    paint(); if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
  }
  function redrawMonth() {   // same page, same places
    if (parts()[0] !== 'month') return;
    var g = document.getElementById('dgrid'), x = g ? g.scrollLeft : 0, d = document.getElementById('dissues'), open = d && d.open;
    route({ keepScroll: true });
    if ((g = document.getElementById('dgrid'))) g.scrollLeft = x;
    if (open && (d = document.getElementById('dissues'))) d.open = true;
  }
  AFTER.month = function (ym, who) {
    if (!validMonth(ym)) ym = defaultMonth();
    if (flash) { say('d-astatus', flash); flash = ''; }
    if (who === 'me' && !AFTER.month.seen) { AFTER.month.seen = location.hash; var sb = document.getElementById('dshare'); if (sb) window.requestAnimationFrame(function () { sb.scrollIntoView({ block: 'start' }); }); }
    if (who !== 'me') AFTER.month.seen = '';
    function on(id, ev, fn) { var b = document.getElementById(id); if (b) b.addEventListener(ev, fn); }
    Array.prototype.forEach.call(main.querySelectorAll('[data-post]'), function (b) { b.addEventListener('click', function () { openPost(b.getAttribute('data-post'), ym); }); });
    function after(msg, err) { redrawMonth(); say('d-astatus', msg, err); }
    on('d-auto', 'click', function () {
      var r = autoDraft(ym);
      after(r.added ? tf(r.left ? 'duty.autoSome' : 'duty.autoAll', { n: r.added, left: r.left }) : t('duty.autoNone'), !r.added);
    });
    on('d-undo', 'click', function () { if (!draftUndo || draftUndo.ym !== ym) return; var m = dutyMonth(ym); m.a = draftUndo.a; draftUndo = null; saveMonth(ym, m); after(t('duty.undone')); });
    on('d-clear', 'click', function () { if (!window.confirm(tf('duty.askClear', { month: monthLabel(ym) }))) return; var m = dutyMonth(ym); draftUndo = { ym: ym, a: m.a }; var keep = {}; Object.keys(m.a).forEach(function (k) { if (isExtraKey(k)) keep[k] = m.a[k]; }); m.a = keep; saveMonth(ym, m); after(t('duty.cleared')); });
    var gm = gridModel(ym);
    on('d-who', 'change', function () { shareWho = this.value; document.getElementById('d-text').value = shareText(gm, ym, shareWho); say('d-sstatus', ''); });
    on('d-copy', 'click', function () {
      var ta = document.getElementById('d-text');
      function ok() { say('d-sstatus', t('duty.copied')); }
      function old() { ta.focus(); ta.select(); try { document.execCommand('copy') ? ok() : say('d-sstatus', t('duty.copyHand')); } catch (e) { say('d-sstatus', t('duty.copyHand')); } }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(ta.value).then(ok, old); else old();
    });
    on('d-ics', 'click', function () { saveFile(shareIcs(gm, ym, shareWho), 'duty-' + ym + (shareWho ? '-mine' : '') + '.ics', 'text/calendar', 'd-sstatus'); });
    on('d-print', 'click', function () { window.print(); });
    function act(id, ask, fn) {
      var b = document.getElementById(id); if (!b) return;
      b.addEventListener('click', function () {
        if (ask && !window.confirm(ask())) return;
        b.disabled = true; say('d-status', t('duty.working'));
        cloud().then(function (api) { if (!api.user()) throw { code: 'signed-out' }; return cloudSync({ force: true }).then(function () { return fn(api, cst().code); }); })
          .then(function (m) { redrawMonth(); say('d-status', m); }, function (e) { b.disabled = false; say('d-status', errText(e), true); });
      });
    }
    act('d-pub', function () { var c = dutyCtx(ym), f = dutyFill(c), n = dutyIssues(c).length; return tf('duty.askPub', { month: monthLabel(ym) }) + (f.got < f.need || n ? '\n\n' + tf('duty.askPubLeft', { open: f.need - f.got, warn: n }) : ''); }, function (api, code) {
      var sum = pubSum(ym), at = new Date().toISOString();
      return api.publish(code, ym, Object.assign(pubDoc(ym), { published: at })).then(function () { var m = dutyMonth(ym); m.pub = { at: at, sum: sum }; saveMonth(ym, m); return tf('duty.published', { month: monthLabel(ym) }); });
    });
    act('d-unpub', function () { return tf('duty.askUnpub', { month: monthLabel(ym) }); }, function (api, code) { return api.unpublish(code, ym).then(function () { var m = dutyMonth(ym); m.pub = null; saveMonth(ym, m); return t('duty.unpublished'); }); });
  };

  /* ===================================================================================
     1.11.0: "My duties" on Home, several residents at once, paste from Google Sheets, hospital Work Schedule form
     Extra data on this device:  me (this device's resident id, never sent), alias ({text typed in a sheet: resident id}), formNo.
     Work Schedule changes sit in the month's own `a` map as 'f-<CODE>|YYYY-MM-DD': [resident ids], so they sync, merge and
     back up like a duty cell, and the security rules need no change. They are never part of a published month.
     =================================================================================== */
  function isFormKey(k) { return k.slice(0, 2) === 'f-'; }
  function isExtraKey(k) { return isPostKey(k) || isFormKey(k); }
  function normName(v) { v = String(v == null ? '' : v); if (v.normalize) v = v.normalize('NFD'); return v.toLowerCase().replace(/[^a-z0-9]/g, ''); }

  /* ---- My duties ---- */
  function meId() { var id = store.get('me', ''); return typeof id === 'string' && id && resident(id) ? id : ''; }
  function myShifts(id) {   // from today on, this month and the next; editors read the draft, residents the published month
    var now = today(), out = [];
    [now.slice(0, 7), addMonths(now.slice(0, 7), 1)].forEach(function (ym) {
      var g = gridModel(ym); if (!g) return;
      var all = gridShifts(g, ym), draft = g.edit && !(g.ctx.m.pub && g.ctx.m.pub.sum === pubSum(ym));
      all.forEach(function (x) {
        if (x.who.indexOf(id) < 0 || x.d < now) return;
        var mates = [];
        all.forEach(function (y) { if (y.d === x.d && y.s.group === x.s.group) y.who.forEach(function (w) { if (w !== id) mates.push(slotName(y.s) + ' ' + g.name(w)); }); });
        out.push({ d: x.d, s: x.s, tm: slotTimes(x.s, x.d), mates: mates, draft: draft });
      });
    });
    return out;
  }
  function myPosts(id, ym) {
    var g = gridModel(ym); if (!g) return [];
    return postRows(g, ym).map(function (x) { var e = x.list.filter(function (l) { return l.id === id; })[0]; return e ? x.post.name + (e.part ? ' (' + partText(e.part, ym) + ')' : '') : ''; }).filter(Boolean);
  }
  function meCard() {
    var all = roster(); if (!all.length) return '';
    var id = meId(), now = today(), ym = now.slice(0, 7);
    if (!id) return '<section class="card mine" id="mine"><h2>' + esc(t('me.h')) + '</h2><p class="muted">' + esc(t('me.pickText')) + '</p><label class="field"><span class="field__l">' + esc(t('me.pick')) + '</span><select id="me-pick"><option value="">' + esc(t('me.choose')) + '</option>' +
      all.slice().sort(byYearThenName).map(function (r) { return '<option value="' + esc(r.id) + '">' + esc(r.name) + '</option>'; }).join('') + '</select></label></section>';
    var list = myShifts(id), tod = list.filter(function (x) { return x.d === now; }), posts = myPosts(id, ym), SHOW = 6;
    var left = list.filter(function (x) { return x.s.group === 'duty' && x.d.slice(0, 7) === ym; }), offN = left.filter(function (x) { return isOffDay(x.d); }).length;
    function line(x) { return '<div class="item' + (x.d === now ? ' is-today' : '') + '"><span class="item__main"><strong>' + esc(shortDate(x.d) + ' · ' + slotName(x.s)) + '</strong><span class="muted">' + esc(x.tm.start + '–' + x.tm.end + (x.mates.length ? ' · ' + tf('me.with', { names: x.mates.join(', ') }) : '') + (x.draft ? ' · ' + t('me.draft') : '')) + '</span></span></div>'; }
    return '<section class="card mine" id="mine"><h2>' + esc(t('me.h')) + '</h2><p class="mine__who"><strong>' + esc(nameOf(id)) + '</strong> <button type="button" class="link-btn" id="me-change">' + esc(t('me.change')) + '</button></p>' +
      (tod.length ? '<p class="mine__today">' + esc(tf('me.today', { what: tod.map(function (x) { return slotName(x.s) + ' ' + x.tm.start + '–' + x.tm.end; }).join(', ') })) + '</p>' : '') +
      (posts.length ? '<p class="mine__post"><span class="muted">' + esc(tf('me.post', { month: monthLabel(ym).split(' ')[0] })) + '</span> ' + esc(posts.join(', ')) + '</p>' : '') +
      (list.length ? '<div class="list">' + list.slice(0, SHOW).map(line).join('') + '</div>' +
          (list.length > SHOW ? '<details class="mine__more"><summary>' + esc(tf('me.more', { n: list.length - SHOW })) + '</summary><div class="list">' + list.slice(SHOW).map(line).join('') + '</div></details>' : '') +
          '<p class="muted mine__sum">' + esc(tf(left.length === 1 ? 'me.left1' : 'me.leftN', { n: left.length, month: monthLabel(ym).split(' ')[0], off: offN })) + '</p>' +
          '<p><a class="btn" href="#/month/' + list[0].d.slice(0, 7) + '/me">' + esc(t('me.file')) + '</a></p>'
        : '<p class="muted">' + esc(t('me.none')) + '</p>') + '</section>';
  }
  AFTER.home = function () {
    var p = document.getElementById('me-pick'), c = document.getElementById('me-change');
    if (p) p.addEventListener('change', function () { if (p.value) { store.set('me', p.value); route({ keepScroll: true }); } });
    if (c) c.addEventListener('click', function () { store.del('me'); route({ keepScroll: true }); var s = document.getElementById('me-pick'); if (s) s.focus(); });
  };

  /* ---- Several residents at once: one per line, parts separated by | or a tab ---- */
  function bulkBox() {
    return '<details class="card bulk"><summary>' + esc(t('bulk.h')) + '</summary><p class="muted">' + rich(t('bulk.text')) + '</p>' +
      '<textarea id="bulk-text" class="dshare__text" rows="6" aria-label="' + esc(t('bulk.h')) + '" placeholder="' + esc(t('bulk.ph')) + '"></textarea>' +
      '<div class="form__acts"><button type="button" class="btn btn--solid" id="bulk-add">' + esc(t('bulk.add')) + '</button><p class="form__status" role="status" id="bulk-status"></p></div></details>';
  }
  function bulkParse(text) {
    var YW = { first: 1, second: 2, third: 3, fourth: 4 }, out = [];
    String(text || '').split(/\r?\n/).forEach(function (ln) {
      var f = ln.split(/\s*[|\t]\s*/).map(function (x) { return x.trim(); }), name = str(f[0], 120);
      if (!name) return;
      var r = { id: '', name: name, short: '', email: '', year: 1, activeFrom: '', activeUntil: '', chiefFrom: '', chiefUntil: '', note: '' };
      f.slice(1).forEach(function (x) {
        var m;
        if (!x) return;
        if (/^[1-9]$/.test(x)) r.year = +x;
        else if ((m = /^(first|second|third|fourth)(\s+year)?$/i.exec(x))) r.year = YW[m[1].toLowerCase()];
        else if ((m = /^(chief|from|until)\s+(\d{4}-\d{2}-\d{2})$/i.exec(x)) && validIso(m[2])) r[{ chief: 'chiefFrom', from: 'activeFrom', until: 'activeUntil' }[m[1].toLowerCase()]] = m[2];
        else if (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x)) r.email = x.toLowerCase();
        else if (!r.short) r.short = str(x, 40);
      });
      out.push(r);
    });
    return out;
  }
  AFTER.roster = function () {
    var b = document.getElementById('bulk-add'); if (!b) return;
    b.addEventListener('click', function () {
      if (!canEdit()) return;
      var list = bulkParse(document.getElementById('bulk-text').value), r = roster().slice(), have = {}, mail = {}, added = 0, skip = 0;
      r.forEach(function (x) { have[normName(x.name)] = 1; if (x.email) mail[x.email] = 1; });
      list.forEach(function (x, i) {
        var k = normName(x.name);
        if (!k || have[k]) { skip++; return; }
        if (x.email && mail[x.email]) x.email = '';
        have[k] = 1; if (x.email) mail[x.email] = 1; x.id = uid('r') + i; r.push(x); added++;
      });
      if (!list.length) { say('bulk-status', t('bulk.none'), true); return; }
      if (added) saveRoster(r);
      var msg = tf(added === 1 ? 'bulk.done1' : 'bulk.doneN', { n: added }) + (skip ? ' ' + tf('bulk.skip', { n: skip }) : '');
      route({ keepScroll: true }); var box = main.querySelector('.bulk'); if (box) box.open = true; say('bulk-status', msg, !added);
    });
  };

  /* ---- Paste from Google Sheets: the calendar made by hand becomes the month's duties ---- */
  function tsvRows(text) {
    text = String(text || '');
    var sep = text.indexOf('\t') > -1 ? '\t' : ',', rows = [], row = [], cell = '', q = false, i, ch;
    for (i = 0; i < text.length; i++) {
      ch = text.charAt(i);
      if (q) { if (ch === '"') { if (text.charAt(i + 1) === '"') { cell += '"'; i++; } else q = false; } else cell += ch; }
      else if (ch === '"' && cell === '') q = true;
      else if (ch === sep) { row.push(cell); cell = ''; }
      else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text.charAt(i + 1) === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
      else cell += ch;
    }
    row.push(cell); rows.push(row);
    return rows.map(function (r) { return r.map(function (c) { return c.replace(/\s*[\r\n]+\s*/g, ' / ').replace(/\s+/g, ' ').trim(); }); });
  }
  var WDRE = /^(sun|mon|tue|wed|thu|fri|sat)/i, WDIX = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 };
  /* -> {cells: [{key, sid, d, names: [text]}], covered: {cell key: 1}, rows: [row names found], wrong: day numbers under the wrong weekday} */
  function parseSheet(text, ym, slots) {
    var rows = tsvRows(text), cols = null, label = 0, cur = {}, maxDay = 0, bySlot = {}, out = { cells: [], covered: {}, rows: [], wrong: 0 }, seenRow = {};
    slots.forEach(function (s) { bySlot[normName(s.post)] = s; });
    rows.forEach(function (r) {
      var wd = [], nums = [], i, m;
      for (i = 0; i < r.length; i++) if ((m = WDRE.exec(r[i])) && /^[a-z]+\.?$/i.test(r[i])) wd.push([i, WDIX[m[1].toLowerCase()]]);
      if (wd.length >= 3) {   // a header row: the day columns start again
        var run = [wd[0]]; for (i = 1; i < wd.length && wd[i][0] === wd[i - 1][0] + 1; i++) run.push(wd[i]);   // only the first unbroken run: side tables are left out
        cols = {}; run.forEach(function (x) { cols[x[0]] = x[1]; }); label = Math.max(0, run[0][0] - 1); cur = {}; maxDay = 0; return;
      }
      var s = bySlot[normName(r[label])];
      if (!s) {   // a row of day numbers?
        var idx = cols ? Object.keys(cols).map(Number) : r.map(function (x, j) { return j; }).filter(function (j) { return j !== label; });
        idx.forEach(function (j) { if (/^\d{1,2}$/.test(r[j] || '') && +r[j] >= 1 && +r[j] <= 31) nums.push([j, +r[j]]); });
        if (!nums.length || (!cols && idx.some(function (j) { return r[j] && !/^\d{1,2}$/.test(r[j]); }))) return;
        cur = {};
        nums.forEach(function (x) {
          if (x[1] < maxDay || x[1] > daysIn(ym)) return;   // the first days of the next month
          var d = ym + '-' + pad2(x[1]);
          if (cols && new Date(d + 'T00:00:00').getDay() !== cols[x[0]]) { out.wrong++; return; }
          cur[x[0]] = d; maxDay = x[1];
        });
        return;
      }
      Object.keys(cur).forEach(function (j) {
        var d = cur[j], key = cellKey(s.id, d), v = r[j] || '';
        out.covered[key] = 1;
        var names = v.split(/\s*[\/,&+;]\s*/).map(function (x) { return x.trim(); }).filter(function (x) { return x && !/^[-–—.·]+$/.test(x) && !/^(jr|sr|md|ii|iii|iv)\.?$/i.test(x); });
        if (names.length) out.cells.push({ key: key, sid: s.id, d: d, names: names });
      });
      if (Object.keys(cur).length && !seenRow[s.id]) { seenRow[s.id] = 1; out.rows.push(s.post); }
    });
    return out;
  }
  function nameKeys(r) {   // every way a sheet may write this resident: full name, short name, surname (one to three words), first name
    var base = String(r.name || '').replace(/,?\s*m\.?d\.?\s*$/i, '').replace(/,?\s*(jr|sr|ii|iii|iv)\.?\s*$/i, ''), w = base.split(/\s+/).filter(Boolean), o = {};
    [r.name, base, r.short, displayName(r), w[0], w.slice(-1).join(' '), w.slice(-2).join(' '), w.slice(-3).join(' ')].forEach(function (x) { var k = normName(x); if (k) o[k] = 1; });
    return o;
  }
  function matchNames(names) {   // {norm: {text, n, ids: [candidates], pick}}
    var all = roster(), keys = all.map(nameKeys), alias = store.get('alias', null) || {}, out = {};
    names.forEach(function (text) {
      var k = normName(text); if (!k) return;
      if (out[k]) { out[k].n++; return; }
      var ids = []; all.forEach(function (r, i) { if (keys[i][k]) ids.push(r.id); });
      out[k] = { text: text, n: 1, ids: ids, pick: alias[k] && resident(alias[k]) ? alias[k] : ids.length === 1 ? ids[0] : '' };
    });
    return out;
  }
  var imp = null;   // {ym, text, res, who}: the paste being checked; gone after a reload
  var flash = '';   // one line shown on the month page after an import
  TITLES['import'] = 'Paste from Google Sheets';
  VIEWS['import'] = function (ym) {
    if (!validMonth(ym)) ym = defaultMonth();
    if (!canEdit()) return missingView();
    if (imp && imp.ym !== ym) imp = null;
    var html = '<div class="wrap page"><p class="crumb"><a href="#/month/' + ym + '">' + esc(monthLabel(ym)) + '</a> / ' + esc(t('imp.h')) + '</p><header class="page__head"><h1>' + esc(t('imp.h')) + '</h1><p>' + esc(tf('imp.intro', { month: monthLabel(ym) })) + '</p></header>' +
      '<ol class="imp__steps"><li>' + rich(t('imp.s1')) + '</li><li>' + rich(t('imp.s2')) + '</li><li>' + rich(t('imp.s3')) + '</li></ol>' +
      '<textarea id="imp-text" class="dshare__text imp__text" rows="8" spellcheck="false" aria-label="' + esc(t('imp.textL')) + '" placeholder="' + esc(t('imp.ph')) + '">' + esc(imp ? imp.text : '') + '</textarea>' +
      '<div class="form__acts"><button type="button" class="btn btn--solid" id="imp-read">' + esc(t('imp.read')) + '</button><p class="form__status" role="status" id="imp-status"></p></div>';
    if (imp && imp.res) {
      var res = imp.res, keys = Object.keys(imp.who), ask = keys.filter(function (k) { return imp.who[k].ids.length !== 1; }), days = {}, all = roster().slice().sort(byYearThenName);
      res.cells.forEach(function (c) { days[c.d] = 1; });
      html += '<section class="card imp__found" id="imp-found"><h2>' + esc(t('imp.foundH')) + '</h2>';
      var wrong = res.wrong ? '<div class="callout callout--caution"><p class="callout__title">' + esc(t('imp.wrongH')) + '</p>' + esc(tf('imp.wrong', { n: res.wrong, month: monthLabel(ym) })) + '</div>' : '';
      if (!res.cells.length) html += wrong + '<p>' + esc(t('imp.nothing')) + '</p>';
      else {
        html += '<p><strong>' + esc(tf('imp.found', { n: res.cells.reduce(function (n, c) { return n + c.names.length; }, 0), days: Object.keys(days).length })) + '</strong> ' + esc(tf('imp.rows', { rows: res.rows.join(', ') })) + '</p>' +
          wrong +
          (ask.length ? '<h3>' + esc(t('imp.askH')) + '</h3><p class="muted">' + esc(t('imp.askText')) + '</p>' + ask.map(function (k) {
            var w = imp.who[k];
            return '<label class="field"><span class="field__l">' + esc(tf(w.n === 1 ? 'imp.name1' : 'imp.nameN', { name: w.text, n: w.n })) + '</span><select data-imp="' + esc(k) + '"><option value="">' + esc(t('imp.skip')) + '</option>' +
              all.slice().sort(function (a, b) { return (w.ids.indexOf(b.id) > -1) - (w.ids.indexOf(a.id) > -1); }).map(function (r) { return '<option value="' + esc(r.id) + '"' + (w.pick === r.id ? ' selected' : '') + '>' + esc(r.name) + '</option>'; }).join('') + '</select></label>';
          }).join('') : '<p class="muted">' + esc(tf('imp.allKnown', { n: keys.length })) + '</p>') +
          '<p class="muted">' + esc(tf('imp.warn', { month: monthLabel(ym) })) + '</p>' +
          '<div class="form__acts"><button type="button" class="btn btn--solid" id="imp-apply">' + esc(tf('imp.apply', { month: monthLabel(ym) })) + '</button></div>';
      }
      html += '</section>';
    }
    return html + '</div>';
  };
  AFTER['import'] = function (ym) {
    if (!validMonth(ym)) ym = defaultMonth();
    var rd = document.getElementById('imp-read'), ap = document.getElementById('imp-apply'); if (!rd) return;
    rd.addEventListener('click', function () {
      var text = document.getElementById('imp-text').value;
      if (!text.trim()) { say('imp-status', t('imp.empty'), true); return; }
      var res = parseSheet(text, ym, rules().slots), names = [];
      res.cells.forEach(function (c) { c.names.forEach(function (n) { names.push(n); }); });
      imp = { ym: ym, text: text, res: res, who: matchNames(names) };
      route({ keepScroll: true });
      var f = document.getElementById('imp-found'); if (f && f.scrollIntoView) f.scrollIntoView({ block: 'start' });
    });
    Array.prototype.forEach.call(main.querySelectorAll('[data-imp]'), function (s) { s.addEventListener('change', function () { if (imp) imp.who[s.getAttribute('data-imp')].pick = s.value; }); });
    if (ap) ap.addEventListener('click', function () {
      if (!imp || !imp.res) return;
      var m = dutyMonth(ym), alias = store.get('alias', null) || {}, put = 0, left = 0;
      draftUndo = { ym: ym, a: dutyMonth(ym).a };
      Object.keys(imp.res.covered).forEach(function (k) { delete m.a[k]; });
      imp.res.cells.forEach(function (c) {
        var ids = [];
        c.names.forEach(function (n) { var w = imp.who[normName(n)], id = w && w.pick; if (id && resident(id)) { if (ids.indexOf(id) < 0) ids.push(id); } else left++; });
        if (ids.length) { m.a[c.key] = ids; put += ids.length; }
      });
      Object.keys(imp.who).forEach(function (k) { var w = imp.who[k]; if (w.pick && w.ids.length !== 1) alias[k] = w.pick; });
      store.set('alias', alias); saveMonth(ym, m);
      flash = tf('imp.done', { n: put }) + (left ? ' ' + tf('imp.left', { n: left }) : '');
      imp = null; location.hash = '#/month/' + ym;
    });
  };

  /* ---- Hospital Work Schedule form: 8 on a working day, 24 on a duty day, X on a free weekend or holiday ---- */
  var FCODES = ['8', 'A8', '24', '16', 'X', 'OC'];
  function fText(code) { return code === 'A8' ? '8' : code; }
  function fClass(code) { return /^(8|A8|24|16|X|OC)$/.test(code) ? 'fc--' + code.toLowerCase() : code ? 'fc--lv' : 'fc--none'; }
  function formAuto(r, d, duty) {
    if (!isActiveOn(r, d)) return '';
    if (duty[r.id + '|' + d]) return '24';
    var u = unavailOn(d).filter(function (x) { return x.rid === r.id; })[0];
    if (u && u.kind === 'leave') return 'L';
    if (u && (u.kind === 'conference' || u.kind === 'exam')) return 'A8';
    return isOffDay(d) ? 'X' : '8';
  }
  function formModel(ym) {
    var c = dutyCtx(ym), sl = {}, duty = {}, over = {}, days = monthDays(ym);
    c.slots.forEach(function (s) { sl[s.id] = s; });
    Object.keys(c.m.a).forEach(function (k) {
      var p = k.split('|');
      if (isFormKey(k)) c.m.a[k].forEach(function (id) { over[id + '|' + p[1]] = p[0].slice(2); });
      else if (sl[p[0]] && sl[p[0]].group === 'duty') c.m.a[k].forEach(function (id) { duty[id + '|' + p[1]] = 1; });
    });
    var people = roster().filter(function (r) { return monthStatus(r, ym) !== 'out'; }).sort(function (a, b) { return ((monthStatus(b, ym) === 'chief') - (monthStatus(a, ym) === 'chief')) || byYearThenName(a, b); });
    return { days: days, rows: people.map(function (r) {
      var hours = 0, cells = days.map(function (d) {
        var o = over[r.id + '|' + d], code = o || formAuto(r, d, duty), n = parseInt(fText(code), 10);
        if (!isNaN(n)) hours += n;
        return { d: d, code: code, set: !!o };
      });
      return { r: r, cells: cells, hours: hours, total: Math.round(hours / 8 * 10) / 10 };
    }) };
  }
  function formTsv(f, first) {
    return f.rows.map(function (x, i) { return [first + i, x.r.name, t('form.area'), 'N/A'].concat(x.cells.map(function (c) { return fText(c.code); })).concat([x.total]).join('\t'); }).join('\n');
  }
  TITLES.form = 'Work Schedule';
  VIEWS.form = function (ym) {
    if (!validMonth(ym)) ym = defaultMonth();
    if (!canEdit()) return missingView();
    var f = formModel(ym), first = int0(store.get('formNo', 1), 1, 999) || 1;
    var head = '<div class="wrap page page--form"><p class="crumb"><a href="#/month/' + ym + '">' + esc(monthLabel(ym)) + '</a> / ' + esc(t('form.h')) + '</p><header class="page__head"><h1>' + esc(t('form.h')) + ' <span class="print-only">' + esc(monthLabel(ym)) + '</span></h1><p class="fhide">' + esc(tf('form.intro', { month: monthLabel(ym) })) + '</p>' +
      '<div class="month__nav"><a class="btn" href="#/form/' + addMonths(ym, -1) + '">‹ ' + esc(monthLabel(addMonths(ym, -1)).split(' ')[0]) + '</a><a class="btn" href="#/form/' + addMonths(ym, 1) + '">' + esc(monthLabel(addMonths(ym, 1)).split(' ')[0]) + ' ›</a></div></header>';
    if (!f.rows.length) return head + '<div class="empty"><h2>' + esc(t('roster.emptyTitle')) + '</h2><p><a href="#/roster">' + esc(t('nav.roster')) + '</a></p></div></div>';
    return head + '<p class="flegend">' + [['24', 'form.l24'], ['8', 'form.l8'], ['A8', 'form.la8'], ['X', 'form.lx'], ['L', 'form.llv']].map(function (x) { return '<span><span class="fc ' + fClass(x[0]) + '">' + esc(fText(x[0])) + '</span> ' + esc(t(x[1])) + '</span>'; }).join('') + '</p>' +
      '<div class="dwho dform table-wrap" id="dform" tabindex="0" role="region" aria-label="' + esc(t('form.h') + ', ' + monthLabel(ym)) + '"><table><thead><tr><th scope="col">' + esc(t('form.name')) + '</th>' +
      f.days.map(function (d) { var h = holidaysOn(d)[0]; return '<th scope="col" class="' + (h ? 'is-holiday' : isOffDay(d) ? 'is-weekend' : '') + '"' + (h ? ' title="' + esc(h.name) + '"' : '') + '><span>' + WD[new Date(d + 'T00:00:00').getDay()].slice(0, 2) + '</span>' + (+d.slice(8)) + '</th>'; }).join('') + '<th scope="col">' + esc(t('form.total')) + '</th></tr></thead><tbody>' +
      f.rows.map(function (x, i) {
        return '<tr><th scope="row"><span class="fno">' + (first + i) + '</span> <span class="fname-full">' + esc(x.r.name) + '</span><span class="fname-short" aria-hidden="true">' + esc(displayName(x.r)) + '</span></th>' + x.cells.map(function (c) {
          return '<td><button type="button" class="fc ' + fClass(c.code) + (c.set ? ' is-set' : '') + '" data-fc="' + esc(x.r.id + '|' + c.d) + '" aria-label="' + esc(displayName(x.r) + ', ' + shortDate(c.d) + ': ' + (fText(c.code) || t('form.blank')) + (c.set ? ', ' + t('form.changed') : '')) + '">' + esc(fText(c.code) || '·') + '</button></td>';
        }).join('') + '<td class="ftotal">' + x.total + '</td></tr>';
      }).join('') + '</tbody></table></div>' +
      '<p class="muted fhide">' + esc(t('form.note')) + '</p>' +
      '<section class="card dshare fhide"><h2>' + esc(t('form.outH')) + '</h2><p class="muted">' + esc(t('form.outText')) + '</p>' +
        '<label class="field field--xs"><span class="field__l">' + esc(t('form.first')) + '</span><input type="number" inputmode="numeric" id="f-first" min="1" max="999" value="' + first + '"></label>' +
        '<div class="form__acts"><button type="button" class="btn btn--solid" id="f-copy">' + esc(t('form.copy')) + '</button><button type="button" class="btn" id="f-print">' + esc(t('duty.print')) + '</button><p class="form__status" role="status" id="f-status"></p></div></section></div>';
  };
  function redrawForm() { var g = document.getElementById('dform'), x = g ? g.scrollLeft : 0; route({ keepScroll: true }); if ((g = document.getElementById('dform'))) g.scrollLeft = x; }
  function openFormCell(key, ym) {
    var p = key.split('|'), rid = p[0], iso = p[1], r = resident(rid); if (!r || !canEdit()) return;
    closeDuty();
    var dlg = dutyDlg = document.createElement('dialog'); dlg.className = 'ddlg'; dlg.setAttribute('aria-labelledby', 'ddlg-h'); document.body.appendChild(dlg);
    var m = dutyMonth(ym), cur = '';
    Object.keys(m.a).forEach(function (k) { if (isFormKey(k) && k.split('|')[1] === iso && m.a[k].indexOf(rid) > -1) cur = k.split('|')[0].slice(2); });
    var NAMES = { '8': 'form.l8', 'A8': 'form.la8', '24': 'form.l24', '16': 'form.l16', 'X': 'form.lx', 'OC': 'form.loc' };
    function opt(code, label) { return '<button type="button" class="item" data-code="' + esc(code) + '" aria-pressed="' + (cur === code) + '"><span class="dtick" aria-hidden="true">' + (cur === code ? '✓' : '') + '</span><span class="item__main"><strong>' + esc(label) + '</strong></span></button>'; }
    dlg.innerHTML = '<div class="ddlg__head"><div><h2 id="ddlg-h">' + esc(displayName(r) + ' · ' + shortDate(iso)) + '</h2><p class="muted">' + esc(t('form.pick')) + '</p></div><button type="button" class="btn sheet__done" data-close>' + esc(t('duty.done')) + '</button></div><div class="ddlg__list">' +
      opt('', t('form.auto')) + FCODES.map(function (c) { return opt(c, fText(c) + ' · ' + t(NAMES[c])); }).join('') +
      '<form class="fcode" id="f-code"><label class="field"><span class="field__l">' + esc(t('form.other')) + '</span><input name="code" maxlength="4" autocapitalize="characters" autocomplete="off" value="' + esc(FCODES.indexOf(cur) < 0 ? cur : '') + '"></label><button class="btn" type="submit">' + esc(t('form.set')) + '</button></form></div>';
    function set(code) {
      var mm = dutyMonth(ym);
      Object.keys(mm.a).forEach(function (k) { if (isFormKey(k) && k.split('|')[1] === iso) mm.a[k] = mm.a[k].filter(function (x) { return x !== rid; }); });
      if (code) { var k = 'f-' + code + '|' + iso; mm.a[k] = (mm.a[k] || []).concat([rid]); }
      saveMonth(ym, mm); closeDuty(); redrawForm();
      var b = Array.prototype.filter.call(main.querySelectorAll('[data-fc]'), function (x) { return x.getAttribute('data-fc') === key; })[0]; if (b) b.focus({ preventScroll: true });
    }
    dlg.addEventListener('click', function (e) {
      if (e.target === dlg || (e.target.closest && e.target.closest('[data-close]'))) { closeDuty(); return; }
      var b = e.target.closest && e.target.closest('[data-code]'); if (b) set(b.getAttribute('data-code'));
    });
    dlg.addEventListener('submit', function (e) { e.preventDefault(); var v = String(dlg.querySelector('[name=code]').value || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4); if (v) set(v); });
    dlg.addEventListener('close', function () { if (dutyDlg === dlg) dutyDlg = null; dlg.remove(); });
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
  }
  AFTER.form = function (ym) {
    if (!validMonth(ym)) ym = defaultMonth();
    var tb = document.getElementById('dform'), cp = document.getElementById('f-copy'), pr = document.getElementById('f-print'), no = document.getElementById('f-first'); if (!tb) return;
    tb.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-fc]'); if (b) openFormCell(b.getAttribute('data-fc'), ym); });
    no.addEventListener('change', function () { store.set('formNo', int0(no.value, 1, 999) || 1); setTimeout(function () { if (parts()[0] === 'form') redrawForm(); }, 0); });
    pr.addEventListener('click', function () { window.print(); });
    cp.addEventListener('click', function () {
      var text = formTsv(formModel(ym), int0(store.get('formNo', 1), 1, 999) || 1);
      function ok() { say('f-status', t('form.copied')); }
      function old() { var ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); var done = false; try { done = document.execCommand('copy'); } catch (e) {} ta.remove(); say('f-status', t(done ? 'form.copied' : 'duty.copyHand'), !done); }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, old); else old();
    });
  };

  /* ---- Drafts and rules in the cloud: one document each, for admins; published months: for every member ---- */
  function planNow() { var o = {}, r = cleanRules(store.get('rules', null)), d = dutyAll(); if (r) o.rules = r; Object.keys(d).sort().forEach(function (k) { if (validMonth(k)) o[k] = cleanMonth(d[k]); }); return o; }
  function planSet(o) { applying = true; var d = {}; Object.keys(o).forEach(function (k) { if (k !== 'rules') d[k] = o[k]; }); if (o.rules) store.set('rules', o.rules); store.set('duty', d); applying = false; }
  function pick3(b, l, r) { return same(l, b) ? r : same(r, b) ? l : (l || r); }
  function mergePlan(b, l, r) {   // per duty cell, so two people can fill different days at the same time
    var out = {}, keys = {}; [b, l, r].forEach(function (x) { Object.keys(x).forEach(function (k) { keys[k] = 1; }); });
    Object.keys(keys).sort().forEach(function (k) {
      if (k === 'rules') { var R = pick3(b.rules, l.rules, r.rules); if (R) out.rules = R; return; }
      var B = b[k] || cleanMonth(null), L = l[k] || cleanMonth(null), Q = r[k] || cleanMonth(null), a = {}, cells = {};
      [B, L, Q].forEach(function (x) { Object.keys(x.a).forEach(function (c) { cells[c] = 1; }); });
      Object.keys(cells).forEach(function (c) { var v = pick3(B.a[c], L.a[c], Q.a[c]); if (v) a[c] = v; });
      out[k] = cleanMonth({ a: a, pub: same(L.pub, B.pub) ? Q.pub : same(Q.pub, B.pub) ? L.pub : (!L.pub || (Q.pub && Q.pub.at > L.pub.at)) ? Q.pub : L.pub });
    });
    return out;
  }
  function syncPlan(api, code, tries) {
    return api.drafts(code).then(function (docs) {
      var rem = {}, rev = {}, loc = planNow(), base = store.get('planBase', null) || {};
      docs.forEach(function (x) { rev[x.id] = x.rev || 0; var v = x.id === 'rules' ? cleanRules(x.d) : validMonth(x.id) ? cleanMonth(x.d) : null; if (v) rem[x.id] = v; });
      var out = mergePlan(base, loc, rem), todo = Object.keys(out).filter(function (k) { return !same(out[k], rem[k]) && (rem[k] || k === 'rules' || Object.keys(out[k].a).length || out[k].pub); });
      return todo.reduce(function (pr, k) { return pr.then(function () { return api.putDraft(code, k, (rev[k] || 0) + 1, out[k]); }); }, Promise.resolve()).then(function () {
        var now = planNow(), fin = same(now, loc) ? out : mergePlan(loc, now, out);   // keep what was tapped while this was sending
        planSet(fin); store.set('planBase', out); cset({ planErr: '' }); return !same(fin, now);
      }, function (e) { if (/permission/i.test(String(e && e.code)) && tries > 0) return syncPlan(api, code, tries - 1); throw e; });
    }).catch(function (e) { if (/permission/i.test(String(e && e.code))) { var was = cst().planErr; cset({ planErr: '1' }); return !was; } throw e; });   // the 1.8.0 security rules are not published yet: the roster still syncs, the grid stays on this device
  }
  function syncPubs(api, code) {
    return api.months(code).then(function (l) { var o = {}; l.forEach(function (x) { if (validMonth(x.month)) o[x.month] = x; }); var ch = !same(o, store.get('pubs', null) || {}); store.set('pubs', o); return ch; },
      function (e) { if (/permission/i.test(String(e && e.code))) return false; throw e; });
  }

  /* ----- Posts and rules: set by the chief resident ----- */
  function slotRow(s) {
    function sel(name, opts, v) { return '<select name="' + name + '">' + opts.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === v ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>'; }
    function f(k, inner) { return '<label class="field field--xs"><span class="field__l">' + esc(t(k)) + '</span>' + inner + '</label>'; }
    function tm(n) { return '<input type="time" name="' + n + '" value="' + esc(s[n]) + '" required>'; }
    function num(n) { return '<input type="number" inputmode="numeric" name="' + n + '" min="0" max="20" value="' + s[n] + '" required>'; }
    return '<fieldset class="card dslotrow" data-slot="' + esc(s.id) + '"><legend class="sr-only">' + esc(slotName(s)) + '</legend><div class="field__row">' + f('duty.rowName', '<input type="text" name="post" maxlength="40" value="' + esc(s.post) + '" required>') + f('duty.group', sel('group', DGROUPS.map(function (x) { return [x, t('duty.g.' + x)]; }), s.group)) + f('duty.type', sel('type', DTYPES.map(function (x) { return [x, t('duty.t.' + x)]; }), s.type)) + '</div><div class="field__row">' +
      f('duty.start', tm('start')) + f('duty.end', tm('end')) + f('duty.need', num('need')) + '</div><div class="field__row">' + f('duty.startOff', tm('startOff')) + f('duty.endOff', tm('endOff')) + f('duty.needOff', num('needOff')) + '</div>' +
      '<div class="dyears"><span class="field__l">' + esc(t('duty.days')) + '</span>' + [1, 2, 3, 4, 5].map(function (d) { return '<label><input type="checkbox" name="d' + d + '"' + (!s.days.length || s.days.indexOf(d) > -1 ? ' checked' : '') + '> ' + esc(WD[d]) + '</label>'; }).join('') + '</div>' +
      '<div class="dyears"><span class="field__l">' + esc(t('duty.years')) + '</span>' + (HOSP.yearLevels || [1, 2, 3]).map(function (y) { return '<label><input type="checkbox" name="y' + y + '"' + (s.years.indexOf(y) > -1 ? ' checked' : '') + '> ' + esc(yearName(y)) + '</label>'; }).join('') + '<button type="button" class="link-btn" data-slotdel>' + esc(t('duty.rowDel')) + '</button></div></fieldset>';
  }
  VIEWS.rules = function () {
    var R = rules(), ed = canEdit(), head = '<div class="wrap page"><header class="page__head"><h1>' + esc(t('nav.rules')) + '</h1><p>' + esc(t(ed ? 'rules.intro' : 'rules.introRead')) + '</p></header>';
    var fixed = '<h2>' + esc(t('rules.fixed')) + '</h2><ul class="prose"><li>' + rich(t('rules.f1')) + '</li><li>' + rich(t('rules.f2')) + '</li></ul></div>';
    if (!ed) return head + '<h2>' + esc(t('rules.posts')) + '</h2><div class="table-wrap"><table><tbody>' + (HOSP.posts || []).map(function (p) { return '<tr><td><strong>' + esc(p.code) + '</strong></td><td>' + esc(p.name) + '</td></tr>'; }).join('') + '</tbody></table></div>' + fixed;
    return head + (R.confirmed ? '<p class="muted">' + esc(tf('duty.confirmed', { when: fmtWhen(R.confirmed) })) + '</p>' : '<div class="callout callout--wait"><p class="callout__title">' + esc(t('duty.draftRulesH')) + '</p>' + esc(t('duty.draftText')) + '</div>') +
      '<form id="d-rules" novalidate><h2>' + esc(t('duty.spacing')) + '</h2><div class="card form"><div class="field__row">' +
        '<label class="field field--sm"><span class="field__l">' + esc(t('duty.minGap')) + '</span><input type="number" inputmode="numeric" name="minGap" min="0" max="14" value="' + R.minGap + '" required><span class="field__h">' + esc(t('duty.minGapH')) + '</span></label>' +
        '<label class="field field--sm"><span class="field__l">' + esc(t('duty.maxNights')) + '</span><input type="number" inputmode="numeric" name="maxNights" min="0" max="31" value="' + R.maxNights + '" required><span class="field__h">' + esc(t('duty.maxNightsH')) + '</span></label></div></div>' +
      '<h2>' + esc(t('duty.rows')) + '</h2><p class="muted">' + esc(t('duty.rowsH')) + '</p><div id="d-slots">' + R.slots.map(slotRow).join('') + '</div><p><button type="button" class="btn" id="d-add">' + icon('plus', 'btn__ico') + esc(t('duty.rowAdd')) + '</button></p>' +
      '<h2>' + esc(t('duty.postsListH')) + '</h2><label class="field"><span class="field__l">' + esc(t('duty.postsList')) + '</span><textarea name="posts" id="d-posts" rows="8">' + esc(R.posts.map(function (p) { return p.name; }).join('\n')) + '</textarea><span class="field__h">' + esc(t('duty.postsListH2')) + '</span></label>' +
      '<div class="form__acts"><button type="submit" class="btn btn--solid" data-confirm="1">' + esc(t('duty.saveConfirm')) + '</button><button type="submit" class="btn">' + esc(t('duty.saveDraft')) + '</button><p class="form__status" role="status" id="d-rstatus"></p></div></form>' + fixed;
  };
  AFTER.rules = function () {
    var f = document.getElementById('d-rules'); if (!f) return;
    var box = document.getElementById('d-slots');
    document.getElementById('d-add').addEventListener('click', function () { var s = defaultRules().slots[0]; s.id = uid('s'); s.post = t('duty.rowNew'); box.insertAdjacentHTML('beforeend', slotRow(s)); box.lastElementChild.querySelector('input').focus(); });
    box.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-slotdel]')) e.target.closest('fieldset').remove(); });
    f.addEventListener('submit', function (e) {
      e.preventDefault(); if (!canEdit()) return;
      var bad = f.querySelector(':invalid:not(fieldset)'); if (bad) { say('d-rstatus', t('duty.badRules'), true); bad.focus(); return; }
      var slots = Array.prototype.map.call(box.querySelectorAll('[data-slot]'), function (x) {
        function v(n) { return x.querySelector('[name=' + n + ']').value; }
        var days = [1, 2, 3, 4, 5].filter(function (d) { return x.querySelector('[name=d' + d + ']').checked; });
        return cleanSlot({ id: x.getAttribute('data-slot'), post: v('post'), group: v('group'), type: v('type'), start: v('start'), end: v('end'), startOff: v('startOff'), endOff: v('endOff'), need: v('need'), needOff: v('needOff'), days: days.length === 5 ? [] : days, years: (HOSP.yearLevels || [1, 2, 3]).filter(function (y) { return x.querySelector('[name=y' + y + ']').checked; }) });
      });
      if (!slots.length) { say('d-rstatus', t('duty.noRows'), true); return; }
      if (slots.some(function (s) { return !s.years.length; })) { say('d-rstatus', t('duty.noYears'), true); return; }
      var ok = {}, d = dutyAll(), lost = 0; slots.forEach(function (s) { ok[s.id] = 1; });
      Object.keys(d).forEach(function (ym) { d[ym] = cleanMonth(d[ym]); Object.keys(d[ym].a).forEach(function (k) { if (!isPostKey(k) && !ok[k.split('|')[0]]) { lost++; delete d[ym].a[k]; } }); });
      if (lost && !window.confirm(tf('duty.askLost', { n: lost }))) return;
      store.set('rules', cleanRules({ confirmed: e.submitter && e.submitter.getAttribute('data-confirm') ? new Date().toISOString() : rules().confirmed, minGap: f.minGap.value, maxNights: f.maxNights.value, posts: f.posts.value.split('\n'), slots: slots }));
      if (lost) store.set('duty', d);
      route({ keepScroll: true }); say('d-rstatus', t('f.saved'));
    });
  };

  /* ===================== CLOUD SYNC (Firebase, 1.7.0) =====================
     One copy of the roster, leaves and holidays for the whole program: js/cloud.js + firestore.rules.
     Admins (the owner, and members the owner makes admin) edit; everyone else reads a copy without emails, notes or reasons.
     The SDK loads only for members or on #/sync. No realtime listeners: sync on open, on return to the app (at most every
     5 minutes), on Sync now, and a few seconds after an admin's change.
     Store: cloud {code, name, state: 'pending' | 'member' | 'removed', admin, last, err}; cloudBase {rev, data} = what the cloud
     held at the last sync, so changes made on two devices are merged one resident, leave or holiday at a time. */
  var CCFG = window.CLOUD_CONFIG || {}, SYNC_EVERY = 5 * 60 * 1000, CLOUD_KEYS = ['cloud', 'cloudBase', 'planBase', 'pubs'];
  var cloudApi = null, cloudLoading = null, cloudLoadErr = '', cloudBusy = null, cloudAgain = false, pushTimer = null, syncPeople = null, syncFlash = '', syncStarted = false, applying = false;
  function cst() { var c = store.get('cloud', null); return c && typeof c === 'object' ? c : {}; }
  function cset(o) { var c = cst(); Object.keys(o).forEach(function (k) { c[k] = o[k]; }); store.set('cloud', c); return c; }
  function isSynced() { var c = cst(); return c.state === 'member' && !!c.code; }
  function canEdit() { var c = cst(); return !isSynced() || !!c.admin; }
  function normCode(v) { return String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12); }
  function fmtCode(c) { return c && c.length === 8 ? c.slice(0, 4) + '-' + c.slice(4) : (c || ''); }
  function newCode() { var A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', r = new Uint32Array(8), s = ''; window.crypto.getRandomValues(r); for (var i = 0; i < 8; i++) s += A[r[i] % A.length]; return s; }
  function loadScript(src) { return new Promise(function (res, rej) { var sc = document.createElement('script'); sc.src = src; sc.onload = res; sc.onerror = function () { sc.remove(); rej({ code: 'network-load' }); }; document.head.appendChild(sc); }); }
  function cloud() {   // promise of the adapter, with the saved sign-in restored
    if (cloudApi) return Promise.resolve(cloudApi);
    if (!cloudLoading) cloudLoading = (window.DS_CLOUD ? Promise.resolve() : loadScript('js/vendor/firebase.js').then(function () { return loadScript('js/cloud.js'); }))
      .then(function () { var api = window.DS_CLOUD(CCFG); return api.ready().then(function () { cloudApi = api; cloudLoadErr = ''; return api; }); })
      .catch(function (e) { cloudLoading = null; cloudLoadErr = errText(e); throw e; });
    return cloudLoading;
  }
  function errText(e) {
    var c = String((e && (e.code || e.message)) || '');
    if (/permission/i.test(c)) return t('sync.errPerm');
    if (/signed-out/.test(c)) return t('sync.errOut');
    if (/popup-closed|cancelled-popup|user-cancelled/i.test(c)) return t('sync.errClosed');
    if (/network|unavailable|offline|fetch|load/i.test(c)) return t('sync.errNet');
    return tf('sync.errOther', { code: c.slice(0, 80) });
  }

  /* Records are rebuilt field by field in a fixed order: it cleans what comes in, and makes two copies comparable as text. */
  function str(v, n) { return typeof v === 'string' ? v.slice(0, n || 300) : ''; }
  function iso0(v) { return validIso(v) ? v : ''; }
  function cleanR(r) { return { id: str(r.id, 60), name: str(r.name, 120), short: str(r.short, 60), email: str(r.email, 120), year: parseInt(r.year, 10) || 1, activeFrom: iso0(r.activeFrom), activeUntil: iso0(r.activeUntil), chiefFrom: iso0(r.chiefFrom), chiefUntil: iso0(r.chiefUntil), note: str(r.note, 500) }; }
  function cleanU(u) { return { id: str(u.id, 60), rid: str(u.rid, 60), from: iso0(u.from), to: iso0(u.to) || iso0(u.from), kind: KINDS.concat('away').indexOf(u.kind) > -1 ? u.kind : 'other', note: str(u.note, 300) }; }
  function cleanH(h) { return { date: iso0(h.date), name: str(h.name, 120), kind: ['local', 'special', 'regular'].indexOf(h.kind) > -1 ? h.kind : 'local' }; }
  function list0(v) { return Array.isArray(v) ? v.filter(function (x) { return x && typeof x === 'object'; }) : []; }
  function cleanAll(d) {
    var h = d.hol && typeof d.hol === 'object' ? d.hol : {};
    return { roster: list0(d.roster).map(cleanR).filter(function (r) { return r.id && r.name; }), unavail: list0(d.unavail).map(cleanU).filter(function (u) { return u.id && u.from; }),
      hol: { added: list0(h.added).map(cleanH).filter(function (x) { return x.date && x.name; }), hidden: (Array.isArray(h.hidden) ? h.hidden : []).filter(function (x) { return typeof x === 'string'; }) } };
  }
  function dataNow() { return cleanAll({ roster: roster(), unavail: unavail(), hol: holState() }); }
  function dataSet(d) { applying = true; store.set('roster', d.roster); store.set('unavail', d.unavail); store.set('hol', d.hol); applying = false; rebuildIndex(); }
  function same(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
  /* What residents may read. Emails, notes and the reason for a leave are left out here, on the admin's device, so they never reach the residents' copy. */
  function publicCopy(d) {
    return { roster: d.roster.map(function (r) { var x = cleanR(r); delete x.email; delete x.note; return x; }), away: d.unavail.map(function (u) { return { id: u.id, rid: u.rid, from: u.from, to: u.to }; }), hol: d.hol };
  }
  /* Three-way merge of one list. A record changed on one side only takes that side. Changed on both: this device's edit wins,
     except that a record deleted on one side and edited on the other is kept. */
  function merge3(base, loc, rem, keyOf) {
    function map(a) { var m = {}; a.forEach(function (x) { m[keyOf(x)] = x; }); return m; }
    var B = map(base), L = map(loc), R = map(rem), out = [], seen = {};
    rem.concat(loc).forEach(function (x) {
      var k = keyOf(x); if (seen[k]) return; seen[k] = true;
      var pick = same(L[k], B[k]) ? R[k] : same(R[k], B[k]) ? L[k] : (L[k] || R[k]);
      if (pick) out.push(pick);
    });
    return out;
  }
  function mergeAll(b, l, r) {
    var id = function (x) { return x.id; }, self = function (x) { return x; };
    var ros = merge3(b.roster, l.roster, r.roster, id), ok = {}; ros.forEach(function (x) { ok[x.id] = true; });
    return { roster: ros, unavail: merge3(b.unavail, l.unavail, r.unavail, id).filter(function (u) { return ok[u.rid]; }), hol: { added: merge3(b.hol.added, l.hol.added, r.hol.added, holKey), hidden: merge3(b.hol.hidden, l.hol.hidden, r.hol.hidden, self) } };
  }
  function forgetProgram(state) {   // removed, left or signed out: the program's names leave this device
    applying = true; ['roster', 'unavail', 'hol', 'cloudBase', 'rules', 'duty', 'pubs', 'planBase', 'me', 'alias'].forEach(function (k) { store.del(k); }); applying = false;
    try { localStorage.removeItem(BK_UNDO); } catch (e) {}   // the undo-import snapshot also holds names
    if (typeof bkPaint === 'function') bkPaint();
    if (state) store.set('cloud', { state: state }); else store.del('cloud');
    syncPeople = null; rebuildIndex();
  }
  function isDirty() { var b = store.get('cloudBase', null); return isSynced() && !!cst().admin && (!b || !same(dataNow(), b.data) || (!cst().planErr && !same(planNow(), store.get('planBase', null) || {}))); }

  function syncAdmin(api, code, tries) {
    return api.pull(code, true).then(function (raw) {
      var rem = raw ? cleanAll(raw) : null, rev = raw ? raw.rev : 0, base = store.get('cloudBase', null), loc = dataNow();
      // No base yet = this device has just joined. The program's copy replaces what was here; the very first device fills an empty space.
      var out = !rem ? loc : !base ? rem : mergeAll(base.data, loc, rem);
      if (rem && !base) { applying = true; ['rules', 'duty', 'planBase'].forEach(function (k) { store.del(k); }); applying = false; }   // just joined: its own drafts go too
      var done = function (r) {
        var now = dataNow(), fin = same(now, loc) ? out : mergeAll(loc, now, out);   // keep what was typed while this was sending
        dataSet(fin); store.set('cloudBase', { rev: r, data: out }); return !same(fin, now);
      };
      if (rem && same(out, rem)) return done(rev);
      return api.push(code, rev + 1, out, publicCopy(out)).then(function () { return done(rev + 1); }, function (e) {
        if (/permission/i.test(String(e && e.code)) && tries > 0) return syncAdmin(api, code, tries - 1);   // someone else saved in between: fetch and merge again
        throw e;
      });
    });
  }
  function syncReader(api, code) {
    return api.pull(code, false).then(function (raw) {
      var d = cleanAll(raw ? { roster: raw.roster, unavail: list0(raw.away).map(function (a) { return { id: a.id, rid: a.rid, from: a.from, to: a.to, kind: 'away' }; }), hol: raw.hol } : {});
      var changed = !same(d, dataNow()); dataSet(d); applying = true; ['cloudBase', 'planBase', 'rules', 'duty'].forEach(function (k) { store.del(k); }); applying = false; return changed;
    });
  }
  function cloudSync(opts) {
    opts = opts || {};
    var c = cst();
    if (!isSynced()) return Promise.resolve(false);
    if (cloudBusy) { if (opts.force) cloudAgain = true; return cloudBusy; }
    if (!opts.force && c.last && Date.now() - Date.parse(c.last) < SYNC_EVERY && !isDirty()) return Promise.resolve(false);
    cloudBusy = cloud().then(function (api) {
      if (!api.user()) throw { code: 'signed-out' };
      return api.status(c.code).then(function (s) {
        var u = api.user();
        if (s.state !== 'member' && !u.owner) { forgetProgram('removed'); return true; }
        var admin = s.admin || u.owner;
        cset({ admin: admin });
        var more = admin ? syncPlan : syncPubs;
        return (admin ? syncAdmin(api, c.code, 2) : syncReader(api, c.code)).then(function (a) { return more(api, c.code, 2).then(function (b) { return a || b; }); });
      });
    }).then(function (changed) { if (isSynced()) cset({ last: new Date().toISOString(), err: '' }); return changed; },
      function (e) { if (isSynced()) cset({ err: errText(e) }); return false; })
      .then(function (changed) {
        cloudBusy = null;
        var k = parts()[0] || 'home';
        // never redraw a page while someone is typing in its form
        if (k === 'sync' || (changed && ['home', 'month', 'roster', 'holidays'].indexOf(k) > -1 && !/^(INPUT|SELECT|TEXTAREA)$/.test((document.activeElement || {}).tagName || ''))) { if (k === 'month') redrawMonth(); else route({ keepScroll: true }); }
        if (cloudAgain) { cloudAgain = false; setTimeout(function () { cloudSync({ force: true }); }, 50); }
        return changed;
      });
    if (parts()[0] === 'sync') paintLast();
    return cloudBusy;
  }
  function touched(k) {   // called by store.set: an admin's change goes to the cloud a few seconds later
    if (applying || ['roster', 'unavail', 'hol', 'rules', 'duty'].indexOf(k) < 0 || !isSynced()) return;
    clearTimeout(pushTimer); pushTimer = setTimeout(function () { cloudSync({ force: true }); }, 2500);
  }
  function cloudAfterRoute() {
    if (syncStarted) return; syncStarted = true;
    var c = cst();
    if (isSynced()) { setTimeout(function () { cloudSync(); }, 500); return; }
    if (c.state === 'pending' && c.code) cloud().then(function (api) { if (api.user()) return checkPending(api); }).catch(function () {});
  }
  function checkPending(api) {
    var c = cst();
    return api.status(c.code).then(function (s) {
      if (s.state === 'pending') return 'pending';
      if (s.state === 'member') { cset({ state: 'member', admin: s.admin }); store.del('cloudBase'); syncFlash = t('sync.approvedYou'); return cloudSync({ force: true }).then(function () { route({ keepScroll: true }); return 'member'; }); }
      store.set('cloud', { state: 'removed' }); if (parts()[0] === 'sync') route({ keepScroll: true }); return 'none';
    });
  }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') cloudSync(); });

  /* ---- #/sync screen ---- */
  function fmtWhen(iso) { var d = new Date(iso); return isNaN(d.getTime()) ? '' : d.toLocaleDateString(locale(), { month: 'short', day: 'numeric' }) + ', ' + d.toLocaleTimeString(locale(), { hour: 'numeric', minute: '2-digit' }); }
  function lastText() { var c = cst(); return cloudBusy ? t('sync.busy') : c.last ? tf('sync.last', { when: fmtWhen(c.last) }) : t('sync.never'); }
  function paintLast() { var el = document.getElementById('sy-last'); if (el) el.textContent = lastText(); }
  function sbtn(id, key, solid, attr) { return '<button type="button" class="btn' + (solid ? ' btn--solid' : '') + '" ' + (id ? 'id="' + id + '" ' : '') + (attr || '') + '>' + esc(t(key)) + '</button>'; }
  function syncNote() { return '<div class="callout"><p class="callout__title">' + esc(t('sync.privH')) + '</p><ul class="prose">' + [1, 2, 3].map(function (i) { return '<li>' + esc(t('sync.priv' + i)) + '</li>'; }).join('') + '</ul></div>'; }
  VIEWS.sync = function () {
    var c = cst(), u = cloudApi ? cloudApi.user() : null, st = '<p class="form__status" id="sy-status" role="status" aria-live="polite"></p>';
    var top = '<div class="wrap page"><header class="page__head"><h1>' + esc(t('nav.sync')) + '</h1><p>' + esc(t('sync.intro')) + '</p></header>', end = syncNote() + '</div>';
    function box(h, p, more) { return '<section class="card sync__box"><h2>' + esc(h) + '</h2><p>' + esc(p) + '</p>' + (more || '') + '</section>'; }
    if (!cloudApi) return top + '<section class="card sync__box">' + (cloudLoadErr ? '<p>' + esc(cloudLoadErr) + '</p>' + sbtn('sy-retry', 'sync.retry', true) : '<p class="muted">' + esc(t('sync.loading')) + '</p>') + '</section></div>';
    var flash = syncFlash ? '<p class="form__status" role="status">' + esc(syncFlash) + '</p>' : ''; syncFlash = '';
    if (!u) return top + (c.state === 'member' ? '<div class="callout callout--wait">' + esc(t('sync.errOut')) + '</div>' : '') + box(t('sync.signH'), t('sync.signText'), '<p>' + sbtn('sy-in', 'sync.signIn', true) + '</p>' + st) + end;
    var who = '<p class="sync__who">' + esc(tf('sync.as', { email: u.email })) + ' <button type="button" class="link-btn" id="sy-out">' + esc(t('sync.signOut')) + '</button></p>';
    if (c.state === 'pending') return top + who + flash + box(t('sync.pendH'), tf('sync.pendText', { name: c.name || fmtCode(c.code) }), '<div class="form__acts">' + sbtn('sy-check', 'sync.check', true) + sbtn('sy-cancel', 'sync.cancel') + '</div>' + st) + end;
    if (!isSynced()) return top + who + flash + (c.state === 'removed' ? '<div class="callout callout--wait">' + esc(t('sync.removed')) + '</div>' : '') +
      '<form class="card sync__box" id="sy-join"><h2>' + esc(t('sync.joinH')) + '</h2><p>' + esc(t('sync.joinText')) + '</p>' + (roster().length ? '<p class="field__h">' + esc(t('sync.joinWarn')) + '</p>' : '') +
        '<label class="field"><span class="field__l">' + esc(t('sync.code')) + '</span><input name="code" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="14" placeholder="ABCD-2345"></label>' +
        '<div class="form__acts"><button class="btn btn--solid" type="submit">' + esc(t('sync.join')) + '</button></div>' + st + '</form>' +
      (u.owner ? '<form class="card sync__box" id="sy-create"><h2>' + esc(t('sync.newH')) + '</h2><p>' + esc(tf('sync.newText', { n: roster().length })) + '</p><label class="field"><span class="field__l">' + esc(t('sync.newName')) + '</span><input name="pname" maxlength="60" value="' + esc((HOSP.shortName || 'MMWGH') + ' Psychiatry') + '"></label><div class="form__acts"><button class="btn" type="submit">' + esc(t('sync.create')) + '</button></div><div id="sy-mine"></div></form>' : '') + end;
    return top + who + flash +
      box(c.name || t('sync.program'), t(c.admin ? 'sync.adminText' : 'sync.memberText'),
        (c.admin ? '<p>' + esc(t('sync.invite')) + ' <strong class="sync__code">' + esc(fmtCode(c.code)) + '</strong> <button type="button" class="link-btn" id="sy-copy">' + esc(t('sync.copy')) + '</button></p>' : '') +
        '<div class="form__acts">' + sbtn('sy-now', 'sync.now', true) + '<span class="muted" id="sy-last">' + esc(lastText()) + '</span></div>' + (c.err ? '<p class="form__status is-error">' + esc(c.err) + '</p>' : '') + st) +
      (c.admin ? '<section class="card sync__box" id="sy-people">' + peopleHTML(u) + '</section>' : '') +
      box(t('sync.leaveH'), t('sync.leaveText'), '<p>' + sbtn('sy-leave', 'sync.leave') + '</p>') + end;
  };
  TITLES.sync = 'Cloud sync';
  function isOwnerEmail(e) { return (CCFG.owners || []).map(function (x) { return x.toLowerCase(); }).indexOf(String(e || '').toLowerCase()) > -1; }
  function rosterMatch(email) { var r = roster().filter(function (x) { return x.email && x.email === String(email || '').toLowerCase(); })[0]; return r ? tf('sync.match', { name: r.name }) : t('sync.noMatch'); }
  function peopleHTML(u) {
    if (!syncPeople) return '<p class="muted">' + esc(t('sync.loading')) + '</p>';
    if (syncPeople.err) return '<p>' + esc(syncPeople.err) + '</p><p>' + sbtn('sy-reload', 'sync.retry') + '</p>';
    function row(p, acts) { return '<li class="item"><span class="item__main"><strong>' + esc(p.name || p.email) + '</strong><span class="muted">' + esc(p.email) + '</span><span class="muted">' + esc(rosterMatch(p.email)) + '</span><span class="form__acts">' + acts + '</span></span></li>'; }
    function b(act, key, p, solid) { return sbtn('', key, solid, 'data-pp="' + act + '" data-uid="' + esc(p.uid) + '"'); }
    return '<h2>' + esc(tf('sync.reqH', { n: syncPeople.requests.length })) + '</h2>' + (syncPeople.requests.length ? '<p>' + esc(t('sync.reqText')) + '</p><ul class="list sync__list">' + syncPeople.requests.map(function (p) { return row(p, b('approve', 'sync.approve', p, true) + b('decline', 'sync.decline', p)); }).join('') + '</ul>' : '<p class="muted">' + esc(t('sync.reqNone')) + '</p>') +
      '<h2>' + esc(tf('sync.memH', { n: syncPeople.members.length })) + '</h2><ul class="list sync__list">' + syncPeople.members.map(function (p) {
        var own = isOwnerEmail(p.email), acts = pill(t(own ? 'sync.owner' : p.admin ? 'sync.admin' : 'sync.reader'), p.admin || own ? 'chief' : 'muted');
        if (u.owner && !own) acts += b(p.admin ? 'unadmin' : 'admin', p.admin ? 'sync.unadmin' : 'sync.mkadmin', p);
        if (p.uid !== u.uid && !own && (u.owner || !p.admin)) acts += b('remove', 'sync.remove', p);
        return row(p, acts);
      }).join('') + '</ul><p><button type="button" class="link-btn" id="sy-reload">' + esc(t('sync.reload')) + '</button></p>';
  }
  function loadPeople(api) {
    var code = cst().code;
    return Promise.all([api.requests(code), api.members(code)]).then(function (r) {
      syncPeople = { requests: r[0].sort(function (a, b) { return a.created - b.created; }), members: r[1].sort(function (a, b) { return (b.admin ? 1 : 0) - (a.admin ? 1 : 0) || String(a.name).localeCompare(String(b.name)); }) };
    }, function (e) { syncPeople = { err: errText(e), requests: [], members: [] }; }).then(function () { if (parts()[0] === 'sync') route({ keepScroll: true }); });
  }
  AFTER.sync = function () {
    function on(id, fn) { var el = document.getElementById(id); if (el) el.addEventListener('click', function () { fn(el); }); }
    function msg(m, err) { say('sy-status', m, err); }
    function again() { if (parts()[0] === 'sync') route({ keepScroll: true }); }
    function fail(b) { return function (e) { if (b) b.disabled = false; msg(e && e.code === 'no-space' ? t('sync.noSpace') : errText(e), true); }; }
    if (!cloudApi) { if (!cloudLoadErr) cloud().then(again, again); on('sy-retry', function () { cloudLoadErr = ''; again(); }); return; }
    var api = cloudApi, u = api.user(), c = cst();
    on('sy-in', function (b) { b.disabled = true; msg(t('sync.signing')); api.signIn().then(function () { if (isSynced()) cloudSync({ force: true }); else if (cst().state === 'pending') checkPending(api).catch(function () {}); again(); }).catch(fail(b)); });
    on('sy-out', function (b) {
      if (!window.confirm(t(isSynced() ? 'sync.confirmOut' : 'sync.confirmOut0'))) return;
      b.disabled = true;
      (isSynced() ? cloudSync({ force: true }) : Promise.resolve()).then(function () {
        if (isDirty() && !window.confirm(t('sync.confirmLose'))) { b.disabled = false; return; }
        var had = isSynced();
        return api.signOut().then(function () { if (had) forgetProgram(''); else store.del('cloud'); again(); });
      }).catch(fail(b));
    });
    function join(code, b) {
      b.disabled = true; msg(t('sync.checking'));
      api.space(code).then(function (sp) {
        if (!sp) throw { code: 'no-space' };
        return api.status(code).then(function (s) {
          if (s.state === 'none' && u.owner) s = { state: 'member', admin: true };
          return s.state === 'none' ? api.request(code).then(function () { return { state: 'pending' }; }) : s;
        }).then(function (s) {
          store.set('cloud', { code: code, name: sp.name, state: s.state, admin: !!s.admin }); store.del('cloudBase');
          if (s.state === 'member') cloudSync({ force: true }); again();
        });
      }).catch(fail(b));
    }
    var jf = document.getElementById('sy-join'), cf = document.getElementById('sy-create');
    if (jf) jf.addEventListener('submit', function (e) { e.preventDefault(); var code = normCode(jf.code.value); if (code.length < 8) { msg(t('sync.badCode'), true); return; } join(code, jf.querySelector('button')); });
    if (cf) {
      cf.addEventListener('submit', function (e) {
        e.preventDefault();
        var code = newCode(), name = cf.pname.value.trim().slice(0, 60) || 'Psychiatry', b = cf.querySelector('button'); b.disabled = true;
        api.create(code, name).then(function () { store.set('cloud', { code: code, name: name, state: 'member', admin: true }); store.del('cloudBase'); cloudSync({ force: true }); again(); }).catch(fail(b));
      });
      api.mine().then(function (l) {
        var m = document.getElementById('sy-mine'); if (!m || !l.length) return;
        m.innerHTML = '<p class="field__h">' + esc(t('sync.existing')) + '</p><div class="form__acts">' + l.map(function (x) { return '<button type="button" class="btn" data-open="' + esc(x.code) + '">' + esc(x.name + ' · ' + fmtCode(x.code)) + '</button>'; }).join('') + '</div>';
        Array.prototype.forEach.call(m.querySelectorAll('[data-open]'), function (b) { b.addEventListener('click', function () { join(b.getAttribute('data-open'), b); }); });
      }).catch(function () {});
    }
    on('sy-check', function (b) { b.disabled = true; checkPending(api).then(function (s) { if (s === 'pending') { b.disabled = false; msg(t('sync.still')); } }).catch(fail(b)); });
    on('sy-cancel', function (b) { b.disabled = true; api.cancel(c.code).then(function () { store.del('cloud'); again(); }).catch(fail(b)); });
    on('sy-now', function (b) { b.disabled = true; cloudSync({ force: true }); });
    on('sy-copy', function () { if (navigator.clipboard) navigator.clipboard.writeText(fmtCode(c.code)).then(function () { msg(t('sync.copied')); }, function () {}); });
    on('sy-leave', function (b) { if (!window.confirm(t('sync.confirmLeave'))) return; b.disabled = true; api.leave(c.code).then(function () { forgetProgram(''); again(); }).catch(fail(b)); });
    if (!isSynced() || !c.admin || !u) return;
    if (!syncPeople) { loadPeople(api); return; }
    on('sy-reload', function () { syncPeople = null; again(); });
    Array.prototype.forEach.call(main.querySelectorAll('[data-pp]'), function (b) {
      b.addEventListener('click', function () {
        var act = b.getAttribute('data-pp'), id = b.getAttribute('data-uid'), p = syncPeople.requests.concat(syncPeople.members).filter(function (x) { return x.uid === id; })[0]; if (!p) return;
        if (act !== 'approve' && !window.confirm(tf('sync.q.' + act, { name: p.name || p.email }))) return;
        b.disabled = true;
        ({ approve: function () { return api.approve(c.code, p); }, decline: function () { return api.decline(c.code, id); }, admin: function () { return api.setAdmin(c.code, id, true); }, unadmin: function () { return api.setAdmin(c.code, id, false); }, remove: function () { return api.remove(c.code, id); } })[act]()
          .then(function () { return loadPeople(api); }).catch(fail(b));
      });
    });
  };
  function syncStrip() {   // Home, until this device is connected
    var c = cst(); if (isSynced() && !c.err) return '';
    var k = isSynced() ? 'err' : c.state === 'pending' ? 'pend' : 'off';
    return '<a class="card sync__strip" href="#/sync">' + icon('cloud', 'nav-ico') + '<span><strong>' + esc(t('sync.home.' + k)) + '</strong><span class="muted">' + esc(k === 'err' ? c.err : t('sync.home.' + k + 'Text')) + '</span></span></a>';
  }

  /* ----- Forms and buttons ----- */
  function formData(f) { var o = {}; Array.prototype.forEach.call(f.elements, function (el) { if (el.name) o[el.name] = String(el.value || '').trim(); }); return o; }
  function say(id, msg, err) { var el = document.getElementById(id); if (el) { el.textContent = msg; el.classList.toggle('is-error', !!err); } }
  main.addEventListener('submit', function (e) {
    var f = e.target, kind = f.getAttribute && f.getAttribute('data-form');
    if (!kind) return;
    e.preventDefault();
    if (!canEdit()) return;
    var d = formData(f);
    if (kind === 'resident') {
      if (!d.name) { say('form-status', t('f.needName'), true); return; }
      var dates = ['activeFrom', 'activeUntil', 'chiefFrom', 'chiefUntil'];
      for (var i = 0; i < dates.length; i++) if (d[dates[i]] && !validIso(d[dates[i]])) { say('form-status', t('f.badDate'), true); return; }
      d.email = d.email.toLowerCase();
      if (d.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email)) { say('form-status', t('f.badEmail'), true); return; }
      if (d.email && roster().some(function (x) { return x.email === d.email && x.id !== f.getAttribute('data-id'); })) { say('form-status', t('f.dupEmail'), true); return; }
      if ((d.activeFrom && d.activeUntil && d.activeFrom > d.activeUntil) || (d.chiefFrom && d.chiefUntil && d.chiefFrom > d.chiefUntil)) { say('form-status', t('f.order'), true); return; }
      var r = roster().slice(), id = f.getAttribute('data-id'), rec = { id: id || uid('r'), name: d.name, short: d.short, email: d.email, year: parseInt(d.year, 10) || 1, activeFrom: d.activeFrom, activeUntil: d.activeUntil, chiefFrom: d.chiefFrom, chiefUntil: d.chiefUntil, note: d.note };
      var at = -1; r.forEach(function (x, j) { if (x.id === rec.id) at = j; });
      if (at > -1) r[at] = rec; else r.push(rec);
      saveRoster(r);
      if (!id) { location.hash = '#/resident/' + encodeURIComponent(rec.id); return; }
      route({ keepScroll: true }); say('form-status', t('f.saved'));
    } else if (kind === 'off') {
      if (!validIso(d.from) || (d.to && !validIso(d.to))) { say('off-status', t('f.badDate'), true); return; }
      if (d.to && d.to < d.from) { say('off-status', t('f.order'), true); return; }
      var u = unavail().slice();
      u.push({ id: uid('u'), rid: f.getAttribute('data-rid'), from: d.from, to: d.to || d.from, kind: KINDS.indexOf(d.kind) > -1 ? d.kind : 'other', note: d.note });
      saveUnavail(u); route({ keepScroll: true }); say('off-status', t('off.added'));
    } else if (kind === 'hol') {
      if (!validIso(d.date) || !d.name) { say('hol-status', t('hol.need'), true); return; }
      var st = holState();
      st.added.push({ date: d.date, name: d.name, kind: ['local', 'special', 'regular'].indexOf(d.kind) > -1 ? d.kind : 'local' });
      store.set('hol', st); rebuildIndex();
      if (location.hash !== '#/holidays/' + d.date.slice(0, 4)) location.hash = '#/holidays/' + d.date.slice(0, 4); else route({ keepScroll: true });
    }
  });
  main.addEventListener('click', function (e) {
    var dc = e.target.closest ? e.target.closest('[data-duty]') : null;
    if (dc) { openDuty(dc.getAttribute('data-duty')); return; }
    var b = e.target.closest ? e.target.closest('[data-act]') : null;
    if (!b) return;
    var act = b.getAttribute('data-act');
    if (!canEdit()) return;
    if (act === 'del-resident') {
      var r = resident(b.getAttribute('data-id'));
      if (!r || !window.confirm(tf('f.confirmRemove', { name: r.name }))) return;
      saveRoster(roster().filter(function (x) { return x.id !== r.id; }));
      saveUnavail(unavail().filter(function (u) { return u.rid !== r.id; }));
      location.hash = '#/roster';
    } else if (act === 'del-off') {
      saveUnavail(unavail().filter(function (u) { return u.id !== b.getAttribute('data-id'); })); route({ keepScroll: true });
    } else if (act === 'toggle-hol' || act === 'del-hol') {
      var key = b.getAttribute('data-key'), st = holState();
      if (act === 'del-hol') st.added = st.added.filter(function (h) { return holKey(h) !== key; });
      else if (st.hidden.indexOf(key) > -1) st.hidden = st.hidden.filter(function (k) { return k !== key; });
      else st.hidden.push(key);
      store.set('hol', st); rebuildIndex(); route({ keepScroll: true });
    }
  });
  rebuildIndex();

  /* ===== Study-app features (flashcards, quiz, spaced repetition) are intentionally NOT included.
     Copy them from the Stahl / DSMVapp repos or /tmp/isaymotion-extract/js-patterns.md section 8 when needed. ===== */

  /* ===== Router ===== */
  function parts() {
    var h = location.hash.replace(/^#\/?/, '');
    return h.split('/').filter(Boolean).map(function (p) { try { return decodeURIComponent(p); } catch (e) { return p; } });
  }
  function titleFor(key) {
    if (has(TITLES, key)) return TITLES[key];
    if (has(SHELL_TITLES, key)) return t(SHELL_TITLES[key]);
    for (var i = 0; i < NAV.length; i++) if (NAV[i].href === '#/' + key) return navLabel(NAV[i]);
    return key;
  }
  function setView(key, html, title) {
    main.innerHTML = html;
    document.title = title ? title + ' — ' + APP_NAME : APP_NAME;
    buildNav();
    updateNavBadges();
  }
  function route(opts) {
    opts = opts || {};
    closeSuggest(); closeDrawer();
    var p = parts(), key = p.length ? p[0] : 'home', restoreY = null;
    if (!opts.keepScroll) {
      scrollMemo[scrollKey] = window.scrollY;                 // the page we are leaving
      scrollKey = location.hash || '#/';
      restoreY = fromHistory && scrollMemo.hasOwnProperty(scrollKey) ? scrollMemo[scrollKey] : null;
      fromHistory = false;
    }
    var html, title, args = p.slice(1);
    if (key !== 'missing' && Object.prototype.hasOwnProperty.call(VIEWS, key) && typeof VIEWS[key] === 'function') {
      html = VIEWS[key].apply(null, args); title = titleFor(key);
    } else {
      key = 'missing'; html = missingView(); title = t('notfound.title');
    }
    setView(key, html, title);
    if (AFTER[key]) AFTER[key].apply(null, args);
    cloudAfterRoute();
    if (opts.focus) main.focus({ preventScroll: true });
    if (opts.keepScroll) return;
    if (restoreY !== null) { window.requestAnimationFrame(function () { window.scrollTo(0, restoreY); }); return; }
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', function () { syncHist(); route({ focus: true }); });
  main.addEventListener('change', function (e) {   // About > Settings
    var n = e.target && e.target.name, v = e.target && e.target.value;
    if (n === 'lang') { setLang(v); var again = main.querySelector('input[name="lang"]:checked'); if (again) again.focus(); }
    else if (n === 'theme') setTheme(v);
    else if (n === 'skin' && window.Skins) Skins.set(v);
    else if (n === 'aboutTextSize') { store.set('textSize', v); applyTextSize(v); }
  });
  main.addEventListener('click', function (e) {
    var f = e.target.closest ? e.target.closest('.search-page .filter[data-kind]') : null;
    if (f) { searchKind = f.getAttribute('data-kind'); route({ keepScroll: true }); }
  });

  /* ===== Mobile tab bar: hides on scroll down, shows on scroll up ===== */
  (function initTabbar() {
    var lastY = window.scrollY, hold = 0, ticking = false;
    // Guard both: classList.add/remove rewrite the attribute even when nothing changes,
    // which would re-fire the MutationObserver below forever.
    function show() { if (document.body.classList.contains('tabbar-hidden')) document.body.classList.remove('tabbar-hidden'); }
    function hide() { if (!document.body.classList.contains('tabbar-hidden')) document.body.classList.add('tabbar-hidden'); }
    function update() {
      ticking = false;
      var y = window.scrollY, dy = y - lastY, max = document.documentElement.scrollHeight - window.innerHeight;
      var a = document.activeElement;
      var typing = !!(a && a.matches && a.matches('input, textarea, select'));
      if (Date.now() < hold || document.body.classList.contains('drawer-open') || typing || y < 80 || y > max - 80) { show(); lastY = y; }
      else if (dy > 10) { hide(); lastY = y; }
      else if (dy < -6) { show(); lastY = y; }
    }
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; window.requestAnimationFrame(update); } }, { passive: true });
    window.addEventListener('hashchange', function () { hold = Date.now() + 700; show(); });
    document.addEventListener('focusin', function (e) { if (e.target.matches && e.target.matches('input, textarea, select')) show(); });
    new MutationObserver(function () { if (document.body.classList.contains('drawer-open')) show(); }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  })();

  /* ===== Backup: export / import / undo (everything stored under PREFIX) ===== */
  var BK_APP = 'dutysched', BK_UNDO = BK_APP + ':undo-import';
  function bkCollect() {
    var data = {};
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k && k.indexOf(PREFIX) === 0 && CLOUD_KEYS.indexOf(k.slice(PREFIX.length)) < 0) data[k.slice(PREFIX.length)] = localStorage.getItem(k);   // this device's cloud connection is not part of a backup
      }
    } catch (e) {}
    return data;
  }
  function bkReplace(data) {
    var keys = [];
    for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && k.indexOf(PREFIX) === 0 && CLOUD_KEYS.indexOf(k.slice(PREFIX.length)) < 0) keys.push(k); }
    keys.forEach(function (k) { localStorage.removeItem(k); });
    Object.keys(data).forEach(function (k) { if (CLOUD_KEYS.indexOf(k) < 0) localStorage.setItem(PREFIX + k, data[k]); });
  }
  function bkSummary(data) {
    var n = Object.keys(data || {}).filter(function (k) { return k !== 'lastBackup'; }).length;
    return n ? tf(n === 1 ? 'backup.item1' : 'backup.itemN', { n: n }) : t('backup.nothing');
  }
  function bkDate(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleDateString(locale(), { year: 'numeric', month: 'short', day: 'numeric' }) + ', ' + d.toLocaleTimeString(locale(), { hour: 'numeric', minute: '2-digit' });
  }
  function bkStatus(msg, isErr) {
    var el = document.getElementById('bk-status');
    if (!el) return;
    el.textContent = msg || '';
    el.classList.toggle('is-error', !!isErr);
  }
  function bkPaint() {
    var meta = document.getElementById('bk-meta'), un = document.getElementById('bk-undo');
    var last = store.get('lastBackup', null);
    if (meta) meta.textContent = tf('backup.onDevice', { summary: bkSummary(bkCollect()) }) + ' ' + (last && bkDate(last) ? tf('backup.lastExported', { date: bkDate(last) }) : t('backup.notExported'));
    var has = false;
    try { has = !!localStorage.getItem(BK_UNDO); } catch (e) {}
    if (un) un.hidden = !has;
  }
  function bkExport() {
    var now = new Date();
    store.set('lastBackup', now.toISOString());
    var data = bkCollect();
    var payload = { app: BK_APP, format: 1, exported: now.toISOString(), attribution: ATTRIBUTION, summary: bkSummary(data), data: data };
    var name = BK_APP + '-backup-' + now.getFullYear() + '-' + pad2(now.getMonth() + 1) + '-' + pad2(now.getDate()) + '.json';
    var json = JSON.stringify(payload, null, 1);
    var standalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone;
    var file = null;
    try { file = new File([json], name, { type: 'application/json' }); } catch (e) {}
    if (standalone && file && navigator.canShare && navigator.canShare({ files: [file] })) {
      // Installed apps on phones cannot always download files; the share sheet can save to Files or send it on.
      navigator.share({ files: [file], title: tf('backup.shareTitle', { app: APP_NAME }) }).then(function () {
        bkStatus(t('backup.shared')); bkPaint();
      }).catch(function () { bkStatus(t('backup.exportCancelled')); });
      return;
    }
    var url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    var a = document.createElement('a');
    a.href = url; a.download = name; a.rel = 'noopener';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    bkStatus(tf('backup.saved', { name: name }));
    bkPaint();
  }
  function bkImport(file) {
    if (!file) return;
    var reader = new FileReader();
    var bad = tf('backup.notBackup', { app: APP_NAME });
    reader.onerror = function () { bkStatus(t('backup.unreadable'), true); };
    reader.onload = function () {
      var p;
      try { p = JSON.parse(reader.result); } catch (e) { bkStatus(bad, true); return; }
      var ok = p && p.app === BK_APP && p.data && typeof p.data === 'object' &&
        Object.keys(p.data).every(function (k) { return typeof p.data[k] === 'string' && k.length < 80; });
      if (ok) Object.keys(p.data).forEach(function (k) { try { JSON.parse(p.data[k]); } catch (e) { ok = false; } });
      if (!ok) { bkStatus(bad, true); return; }
      var msg = tf('backup.confirmImport', { date: bkDate(p.exported) || t('backup.unknownDate'), backup: bkSummary(p.data), device: bkSummary(bkCollect()) }) + (isSynced() && cst().admin ? '\n\n' + t('sync.importWarn') : '');
      if (!window.confirm(msg)) { bkStatus(t('backup.importCancelled')); return; }
      try {
        localStorage.setItem(BK_UNDO, JSON.stringify({ saved: new Date().toISOString(), data: bkCollect() }));
        bkReplace(p.data);
      } catch (e) { bkStatus(t('backup.importFailed'), true); return; }
      bkStatus(t('backup.imported'));
      setTimeout(function () { location.reload(); }, 700);
    };
    reader.readAsText(file);
  }
  function bkUndo() {
    var snap; try { snap = JSON.parse(localStorage.getItem(BK_UNDO)); } catch (e) {}
    if (!snap || !snap.data) { bkPaint(); return; }
    if (!window.confirm(tf('backup.confirmUndo', { summary: bkSummary(snap.data) }))) return;
    try { bkReplace(snap.data); localStorage.removeItem(BK_UNDO); } catch (e) { bkStatus(t('backup.undoFailed'), true); return; }
    bkStatus(t('backup.restored'));
    setTimeout(function () { location.reload(); }, 700);
  }
  (function initBackup() {
    var ex = document.getElementById('bk-export'), fi = document.getElementById('bk-file'), un = document.getElementById('bk-undo');
    if (!ex || !fi) return;
    ex.addEventListener('click', bkExport);
    fi.addEventListener('change', function () { bkImport(fi.files && fi.files[0]); fi.value = ''; });
    if (un) un.addEventListener('click', bkUndo);
    bkPaint();
  })();

  /* ===== Language switching: static markup (data-i18n / data-i18n-attr in index.html), then re-render ===== */
  function applyStatic() {
    document.documentElement.setAttribute('lang', lang);
    var els = document.querySelectorAll('[data-i18n]'), i, v;
    for (i = 0; i < els.length; i++) { v = t(els[i].getAttribute('data-i18n')); if (v !== els[i].getAttribute('data-i18n')) els[i].textContent = v; }
    els = document.querySelectorAll('[data-i18n-attr]');
    for (i = 0; i < els.length; i++) {
      var pairs = els[i].getAttribute('data-i18n-attr').split(';');
      for (var j = 0; j < pairs.length; j++) {
        var at = pairs[j].indexOf(':'), key = pairs[j].slice(at + 1);
        if (at > 0 && t(key) !== key) els[i].setAttribute(pairs[j].slice(0, at), t(key));
      }
    }
    var brand = document.querySelector('.brand');
    if (brand) brand.setAttribute('aria-label', tf('brand.home', { name: APP_NAME }));
    var panel = document.getElementById('textSizePanel');
    if (panel) panel.setAttribute('aria-label', t('textsize.title'));
    labelCollapse();
    applyTheme(getTheme());
  }
  function setLang(l) {
    lang = l === 'tl' ? 'tl' : 'en';
    store.set('lang', lang);
    applyStatic();
    bkPaint();
    var panel = document.getElementById('textSizePanel');
    if (panel && !panel.hidden) { panel.hidden = true; var tb = document.getElementById('textSizeBtn'); if (tb) tb.setAttribute('aria-expanded', 'false'); }
    route({ keepScroll: true });   // re-render the current view and the menu in the new language
  }

  /* ===== Start ===== */
  applyStatic();
  route();

  /* ===== Service worker (https or localhost only) ===== */
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
  }
})();
