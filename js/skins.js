/* Colour themes ("skins") for isaymotion apps — shared module, same file in every app.
   A skin overrides the Companion colour tokens (--night, --paper, --ink, --accent …) for light and dark.
   "app" = no override: the app's own colours. The light/dark/device theme button keeps working;
   fixed skins (Pocket LCD = light only, OLED black = dark only) look the same in both.
   Usage in js/app.js:
     Skins.init({ get: function () { return store.get('skin', 'app'); }, set: function (v) { store.set('skin', v); } });
     panel HTML: Skins.pickerHTML(title)   change: if (e.target.name === 'skin') Skins.set(e.target.value);
   Palettes are contrast-checked (text ≥ 4.5:1) by tools in the isaymotion-app-design skill. */
(function () {
  var DATA = {"lcd":{"name":"Pocket LCD","light":{"night":"#0F380F","night-deep":"#0A280A","night-ink":"#C4DC5A","night-ink-2":"#A9C83A","paper":"#9BBC0F","surface":"#ADCB2E","tint":"#8BAC0F","side":"#93B40F","ink":"#0F380F","ink-2":"#163D16","ink-3":"#1E461E","rule":"#306230","accent":"#0F380F","accent-ink":"#C4DC5A","focus":"#0F380F","mark":"#D6EA7A","upd-bg":"#8BAC0F","leaf-ink":"#0F380F","hero-a":"#8BAC0F","hero-b":"#9CBC1E","hero-c":"#93B40F","petal-a":"#93B40F","petal-b":"#8BAC0F"},"fixed":"light","pixel":true},"retro":{"name":"8-bit Red","light":{"night":"#8E1B1B","night-deep":"#6E1212","night-ink":"#F7EEDC","night-ink-2":"#EBCFC2","paper":"#F4EBD9","surface":"#FFFAF0","tint":"#EADFC8","side":"#EFE5D0","ink":"#2A1E1A","ink-2":"#4E3F38","ink-3":"#66554C","rule":"#D8C9AE","accent":"#A31F1F","accent-ink":"#FFFFFF","focus":"#A31F1F","mark":"#F5D77A","upd-bg":"#EADFC8","leaf-ink":"#A31F1F","hero-a":"#EADFC8","hero-b":"#F4ECDC","hero-c":"#EFE5D0","petal-a":"#EFE5D0","petal-b":"#EADFC8"},"dark":{"night":"#4A0E0E","night-deep":"#350909","night-ink":"#F7EEDC","night-ink-2":"#E2C9B8","paper":"#1A1210","surface":"#241A17","tint":"#2E211D","side":"#241A16","ink":"#F4EBD9","ink-2":"#D9C8B0","ink-3":"#BBA88F","rule":"#3E2E28","accent":"#F4877A","accent-ink":"#1A1210","focus":"#F4877A","mark":"#6B4A12","upd-bg":"#2E211D","leaf-ink":"#F4877A","hero-a":"#2E211D","hero-b":"#291E1A","hero-c":"#241A16","petal-a":"#241A16","petal-b":"#2E211D"},"pixel":true},"indigo":{"name":"Indigo handheld","light":{"night":"#3E2F8C","night-deep":"#2A1F66","night-ink":"#EEEAFB","night-ink-2":"#CFC7F2","paper":"#F3F1FA","surface":"#FFFFFF","tint":"#E7E3F7","side":"#EDEAF8","ink":"#1E1A33","ink-2":"#4A4466","ink-3":"#5E5878","rule":"#D6D0EE","accent":"#4B3AB0","accent-ink":"#FFFFFF","focus":"#4B3AB0","mark":"#E3F7B0","upd-bg":"#E7E3F7","leaf-ink":"#4B3AB0","hero-a":"#E7E3F7","hero-b":"#F3F1FB","hero-c":"#EDEAF8","petal-a":"#EDEAF8","petal-b":"#E7E3F7"},"dark":{"night":"#1D1645","night-deep":"#140F33","night-ink":"#ECE8FA","night-ink-2":"#C9C2E8","paper":"#120F24","surface":"#1B1733","tint":"#241F42","side":"#1B1733","ink":"#ECE8FA","ink-2":"#C9C2E8","ink-3":"#ABA3D2","rule":"#332C58","accent":"#AFA2FF","accent-ink":"#120F24","focus":"#AFA2FF","mark":"#4A5A1A","upd-bg":"#241F42","leaf-ink":"#AFA2FF","hero-a":"#241F42","hero-b":"#201B3A","hero-c":"#1B1733","petal-a":"#1B1733","petal-b":"#241F42"}},"pastel":{"name":"Pastel","light":{"night":"#C9D4F2","night-deep":"#B6C3EA","night-ink":"#262A45","night-ink-2":"#454A69","paper":"#FFF6F0","surface":"#FFFFFF","tint":"#E6F5EC","side":"#F2F6EE","ink":"#2E2A33","ink-2":"#544E5C","ink-3":"#665F6E","rule":"#EEDFD6","accent":"#6A4BB5","accent-ink":"#FFFFFF","focus":"#6A4BB5","mark":"#FFE0C2","upd-bg":"#E6F5EC","leaf-ink":"#6A4BB5","hero-a":"#E6F5EC","hero-b":"#F2FAF6","hero-c":"#F2F6EE","petal-a":"#F2F6EE","petal-b":"#E6F5EC"},"dark":{"night":"#2E3350","night-deep":"#232740","night-ink":"#E3E8FA","night-ink-2":"#C3C9E4","paper":"#1E1B24","surface":"#28242F","tint":"#2F3A35","side":"#262A2C","ink":"#F1ECF2","ink-2":"#D2CAD6","ink-3":"#B5ACBA","rule":"#3B3644","accent":"#C3A9F5","accent-ink":"#1E1B24","focus":"#C3A9F5","mark":"#5A4630","upd-bg":"#2F3A35","leaf-ink":"#C3A9F5","hero-a":"#2F3A35","hero-b":"#2C2F32","hero-c":"#262A2C","petal-a":"#262A2C","petal-b":"#2F3A35"},"lightChrome":true},"sepia":{"name":"Sepia paper","light":{"night":"#4A3A2A","night-deep":"#3A2C1F","night-ink":"#F6EBDA","night-ink-2":"#DCCAB0","paper":"#F3E7D3","surface":"#FBF4E8","tint":"#EADBC2","side":"#EEE1CA","ink":"#33281D","ink-2":"#55473A","ink-3":"#685848","rule":"#DBC9AB","accent":"#7A4E22","accent-ink":"#FFFFFF","focus":"#7A4E22","mark":"#F2D48C","upd-bg":"#EADBC2","leaf-ink":"#7A4E22","hero-a":"#EADBC2","hero-b":"#F2E8D5","hero-c":"#EEE1CA","petal-a":"#EEE1CA","petal-b":"#EADBC2"},"dark":{"night":"#2A2016","night-deep":"#1F1810","night-ink":"#F1E4CF","night-ink-2":"#D6C4A8","paper":"#1C1610","surface":"#262018","tint":"#30281E","side":"#261F17","ink":"#F1E4CF","ink-2":"#D6C4A8","ink-3":"#BAA689","rule":"#43382A","accent":"#E0A868","accent-ink":"#1C1610","focus":"#E0A868","mark":"#5E4618","upd-bg":"#30281E","leaf-ink":"#E0A868","hero-a":"#30281E","hero-b":"#2B241B","hero-c":"#261F17","petal-a":"#261F17","petal-b":"#30281E"}},"contrast":{"name":"High contrast","light":{"night":"#000000","night-deep":"#000000","night-ink":"#FFFFFF","night-ink-2":"#FFFFFF","paper":"#FFFFFF","surface":"#FFFFFF","tint":"#EDEDED","side":"#F6F6F6","ink":"#000000","ink-2":"#1A1A1A","ink-3":"#2B2B2B","rule":"#000000","accent":"#0039A6","accent-ink":"#FFFFFF","focus":"#0039A6","mark":"#FFE14D","upd-bg":"#EDEDED","leaf-ink":"#0039A6","hero-a":"#EDEDED","hero-b":"#F6F6F6","hero-c":"#F6F6F6","petal-a":"#F6F6F6","petal-b":"#EDEDED"},"dark":{"night":"#000000","night-deep":"#000000","night-ink":"#FFFFFF","night-ink-2":"#FFFFFF","paper":"#000000","surface":"#000000","tint":"#1A1A1A","side":"#0D0D0D","ink":"#FFFFFF","ink-2":"#F0F0F0","ink-3":"#E0E0E0","rule":"#FFFFFF","accent":"#FFE14D","accent-ink":"#000000","focus":"#FFE14D","mark":"#7A6400","upd-bg":"#1A1A1A","leaf-ink":"#FFE14D","hero-a":"#1A1A1A","hero-b":"#0D0D0D","hero-c":"#0D0D0D","petal-a":"#0D0D0D","petal-b":"#1A1A1A"}},"oled":{"name":"OLED black","dark":{"night":"#000000","night-deep":"#000000","night-ink":"#E6E6E6","night-ink-2":"#ABABAB","paper":"#000000","surface":"#121212","tint":"#1C1C1C","side":"#0E0E0E","ink":"#EDEDED","ink-2":"#C2C2C2","ink-3":"#A3A3A3","rule":"#2A2A2A","accent":"#4FD1C5","accent-ink":"#002B28","focus":"#4FD1C5","mark":"#33503D","upd-bg":"#1C1C1C","leaf-ink":"#4FD1C5","hero-a":"#1C1C1C","hero-b":"#171717","hero-c":"#0E0E0E","petal-a":"#0E0E0E","petal-b":"#1C1C1C"},"fixed":"dark"},"ube":{"name":"Ube","light":{"night":"#5B2A86","night-deep":"#3F1A63","night-ink":"#F6EEFF","night-ink-2":"#D9C6F0","paper":"#F7F0FB","surface":"#FFFFFF","tint":"#EEDFF8","side":"#F2E8FA","ink":"#2A1838","ink-2":"#4F3E5D","ink-3":"#63526F","rule":"#E0CCEE","accent":"#6E2FA3","accent-ink":"#FFFFFF","focus":"#6E2FA3","mark":"#F7DD8F","upd-bg":"#EEDFF8","leaf-ink":"#6E2FA3","hero-a":"#EEDFF8","hero-b":"#F6EFFC","hero-c":"#F2E8FA","petal-a":"#F2E8FA","petal-b":"#EEDFF8"},"dark":{"night":"#2A1240","night-deep":"#1E0C30","night-ink":"#F3EAFB","night-ink-2":"#D6C4E6","paper":"#160D1F","surface":"#20142C","tint":"#2B1C3A","side":"#20142C","ink":"#F3EAFB","ink-2":"#D6C4E6","ink-3":"#B9A4CD","rule":"#3D2A50","accent":"#D2A6FF","accent-ink":"#160D1F","focus":"#D2A6FF","mark":"#5E4A12","upd-bg":"#2B1C3A","leaf-ink":"#D2A6FF","hero-a":"#2B1C3A","hero-b":"#261833","hero-c":"#20142C","petal-a":"#20142C","petal-b":"#2B1C3A"}},"mango":{"name":"Mango","light":{"night":"#FFB627","night-deep":"#F0A20E","night-ink":"#33240A","night-ink-2":"#55400F","paper":"#FFF8E6","surface":"#FFFFFF","tint":"#FFEFC2","side":"#FFF4D4","ink":"#33240A","ink-2":"#5C4818","ink-3":"#6E5826","rule":"#F3DDA4","accent":"#A84F0A","accent-ink":"#FFFFFF","focus":"#A84F0A","mark":"#C9F0A8","upd-bg":"#FFEFC2","leaf-ink":"#A84F0A","hero-a":"#FFEFC2","hero-b":"#FFF7E0","hero-c":"#FFF4D4","petal-a":"#FFF4D4","petal-b":"#FFEFC2"},"dark":{"night":"#3A2A05","night-deep":"#2A1E03","night-ink":"#FFD68A","night-ink-2":"#E9C47A","paper":"#1A1508","surface":"#241D0C","tint":"#2E2510","side":"#241D0C","ink":"#FFF3D6","ink-2":"#E6D3A6","ink-3":"#CBB583","rule":"#433716","accent":"#FFB627","accent-ink":"#1A1508","focus":"#FFB627","mark":"#3E5A1E","upd-bg":"#2E2510","leaf-ink":"#FFB627","hero-a":"#2E2510","hero-b":"#29210E","hero-c":"#241D0C","petal-a":"#241D0C","petal-b":"#2E2510"},"lightChrome":true},"jeepney":{"name":"Jeepney","light":{"night":"#1D3FA8","night-deep":"#142E80","night-ink":"#FFFFFF","night-ink-2":"#FFD23F","paper":"#FFFDF5","surface":"#FFFFFF","tint":"#FFF1C9","side":"#FFF7DF","ink":"#1B1B1B","ink-2":"#404040","ink-3":"#545454","rule":"#E9DDB8","accent":"#C8102E","accent-ink":"#FFFFFF","focus":"#C8102E","mark":"#FFE27A","upd-bg":"#FFF1C9","leaf-ink":"#C8102E","hero-a":"#FFF1C9","hero-b":"#FFF8E4","hero-c":"#FFF7DF","petal-a":"#FFF7DF","petal-b":"#FFF1C9"},"dark":{"night":"#0F2160","night-deep":"#0A1745","night-ink":"#FFFFFF","night-ink-2":"#FFD23F","paper":"#0E1220","surface":"#161B2E","tint":"#1F2640","side":"#161C30","ink":"#F2F4FA","ink-2":"#CBD1E6","ink-3":"#AAB2CE","rule":"#2C3556","accent":"#FF7A8C","accent-ink":"#0E1220","focus":"#FF7A8C","mark":"#5C4A0A","upd-bg":"#1F2640","leaf-ink":"#FF7A8C","hero-a":"#1F2640","hero-b":"#1A2037","hero-c":"#161C30","petal-a":"#161C30","petal-b":"#1F2640"}},"sunset":{"name":"Manila Bay sunset","light":{"night":"#B83B5E","night-deep":"#932A4A","night-ink":"#FFF3EC","night-ink-2":"#FFE6DA","paper":"#FFF3EC","surface":"#FFFFFF","tint":"#FFE0D2","side":"#FFEADF","ink":"#2D1520","ink-2":"#553641","ink-3":"#684853","rule":"#F4CDBE","accent":"#B3400B","accent-ink":"#FFFFFF","focus":"#B3400B","mark":"#FFD08A","upd-bg":"#FFE0D2","leaf-ink":"#B3400B","hero-a":"#FFE0D2","hero-b":"#FFF0E8","hero-c":"#FFEADF","petal-a":"#FFEADF","petal-b":"#FFE0D2"},"dark":{"night":"#4A1830","night-deep":"#381224","night-ink":"#FFEDE6","night-ink-2":"#EBC6BB","paper":"#1C0F16","surface":"#26151E","tint":"#321C27","side":"#27161E","ink":"#FFEDE6","ink-2":"#E8C9C0","ink-3":"#CBA9A0","rule":"#462837","accent":"#FF9A6B","accent-ink":"#1C0F16","focus":"#FF9A6B","mark":"#6A3A12","upd-bg":"#321C27","leaf-ink":"#FF9A6B","hero-a":"#321C27","hero-b":"#2C1822","hero-c":"#27161E","petal-a":"#27161E","petal-b":"#321C27"}}};
  var ORDER = ['app', 'lcd', 'retro', 'indigo', 'pastel', 'sepia', 'contrast', 'oled', 'ube', 'mango', 'jeepney', 'sunset'];
  var MODE_NOTE = { light: 'light only', dark: 'dark only' };
  var io = { get: function () { return 'app'; }, set: function () {} };
  var appSwatch = null, cur = 'app';
  var root = document.documentElement;
  var mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

  function block(v) { var s = ''; for (var k in v) s += '--' + k + ':' + v[k] + ';'; return s; }
  function css(id) {
    var d = DATA[id]; if (!d) return '';
    var L = d.light || d.dark, D = d.dark || d.light;
    var l = block(L) + 'color-scheme:' + (d.light ? 'light' : 'dark') + ';';
    var k = block(D) + 'color-scheme:' + (d.dark ? 'dark' : 'light') + ';';
    var out = ':root[data-skin="' + id + '"]{' + l + '}' +
      ':root[data-skin="' + id + '"][data-theme="dark"]{' + k + '}' +
      '@media (prefers-color-scheme: dark){:root[data-skin="' + id + '"]:not([data-theme="light"]){' + k + '}}';
    if (d.pixel) out += ':root[data-skin="' + id + '"]{--display:"Silkscreen",ui-monospace,monospace}:root[data-skin="' + id + '"] .brand__name{font-size:.86rem;letter-spacing:0}';
    if (d.lightChrome) out += ':root[data-skin="' + id + '"]:not([data-theme="dark"]) .topbar :is(button,input,a){border-color:rgba(0,0,0,.22)}' +
      '@media (prefers-color-scheme: dark){:root[data-skin="' + id + '"]:not([data-theme]) .topbar :is(button,input,a){border-color:rgba(255,255,255,.2)}}';
    return out;
  }
  function fontOnce() {
    if (document.getElementById('skin-font')) return;
    var l = document.createElement('link'); l.id = 'skin-font'; l.rel = 'stylesheet';
    l.href = 'https://fonts.googleapis.com/css2?family=Silkscreen&display=swap';
    document.head.appendChild(l);
  }
  function meta() {
    var m = document.querySelector('meta[name="theme-color"]'); if (!m) return;
    var c = getComputedStyle(root).getPropertyValue('--night').trim(); if (c && m.getAttribute('content') !== c) m.setAttribute('content', c);
  }
  function apply(id) {
    if (id !== 'app' && !DATA[id]) id = 'app';
    cur = id;
    var el = document.getElementById('skin-css');
    if (id === 'app') { root.removeAttribute('data-skin'); if (el) el.textContent = ''; }
    else {
      if (!el) { el = document.createElement('style'); el.id = 'skin-css'; }
      document.head.appendChild(el);   // keep it last so it wins over css/app.css
      el.textContent = css(id);
      root.setAttribute('data-skin', id);
      if (DATA[id].pixel) fontOnce();
    }
    meta();
    var r = document.querySelectorAll('input[name="skin"]');
    for (var i = 0; i < r.length; i++) r[i].checked = r[i].value === id;
    var n = document.querySelectorAll('[data-skin-note]');
    for (var j = 0; j < n.length; j++) n[j].textContent = note(id);
  }
  function note(id) {
    if (id === 'app') return 'App colour · light and dark';
    var d = DATA[id]; return d.name + ' · ' + (d.fixed ? MODE_NOTE[d.fixed] : 'light and dark');
  }
  function swatch(id) {
    if (id === 'app') return appSwatch;
    var p = DATA[id].light || DATA[id].dark;
    return { night: p.night, paper: p.paper, accent: p.accent };
  }
  function label(id) { return id === 'app' ? 'App colour' : DATA[id].name; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function pickerHTML(title) {
    return '<div class="skin-pick"><p class="text-size-panel__title">' + esc(title || 'Colour') + '</p><div class="skin-grid" role="radiogroup" aria-label="' + esc(title || 'Colour') + '">' +
      ORDER.map(function (id) {
        var s = swatch(id);
        return '<label class="skin-opt" title="' + esc(label(id)) + '"><input type="radio" name="skin" value="' + id + '"' + (id === cur ? ' checked' : '') + '>' +
          '<span class="skin-dot" aria-hidden="true" style="--sw-a:' + s.night + ';--sw-b:' + s.paper + ';--sw-c:' + s.accent + '"></span>' +
          '<span class="skin-name">' + esc(label(id).replace('Manila Bay sunset', 'Sunset').replace('Indigo handheld', 'Indigo').replace('Sepia paper', 'Sepia')) + '</span></label>';
      }).join('') + '</div><p class="skin-note" data-skin-note>' + esc(note(cur)) + '</p></div>';
  }
  function init(o) {
    io = o || io;
    var cs = getComputedStyle(root);   // read the app's own colours before any skin is applied
    appSwatch = { night: cs.getPropertyValue('--night').trim() || '#333', paper: cs.getPropertyValue('--paper').trim() || '#fff', accent: cs.getPropertyValue('--accent').trim() || '#06c' };
    if (!document.getElementById('skin-base')) {
      var b = document.createElement('style'); b.id = 'skin-base';
      b.textContent = '.text-size-panel{max-height:calc(100vh - var(--top,64px) - 24px);overflow-y:auto}.skin-pick{margin-top:14px}.skin-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px 4px}' +
        '.skin-opt{display:flex;flex-direction:column;align-items:center;gap:4px;min-height:62px;cursor:pointer;position:relative;padding:2px 0;border-radius:10px}' +
        '.skin-opt input{position:absolute;opacity:0;width:1px;height:1px}' +
        '.skin-dot{width:40px;height:40px;border-radius:50%;background:linear-gradient(var(--sw-a) 50%,var(--sw-b) 50%);box-shadow:0 0 0 1px var(--rule);position:relative}' +
        '.skin-dot::after{content:"";position:absolute;left:50%;top:68%;width:10px;height:10px;margin:-5px 0 0 -5px;border-radius:50%;background:var(--sw-c)}' +
        '.skin-opt input:checked+.skin-dot{box-shadow:0 0 0 2px var(--surface),0 0 0 4px var(--accent)}' +
        '.skin-opt input:focus-visible+.skin-dot{outline:3px solid var(--focus);outline-offset:4px}' +
        '.skin-name{font-size:.72rem;line-height:1.15;text-align:center}.skin-opt input:checked~.skin-name{font-weight:700}' +
        '.skin-note{margin:10px 0 0;font-size:.8rem;color:var(--ink-2)}';
      document.head.appendChild(b);
    }
    apply(String(io.get() || 'app'));
    var mo = window.MutationObserver ? new MutationObserver(meta) : null;
    if (mo) mo.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    var tm = document.querySelector('meta[name="theme-color"]');   // the app's own theme code may rewrite it; keep the skin's colour
    if (mo && tm) new MutationObserver(meta).observe(tm, { attributes: true, attributeFilter: ['content'] });
    if (mq) { var f = function () { setTimeout(meta, 0); }; if (mq.addEventListener) mq.addEventListener('change', f); else if (mq.addListener) mq.addListener(f); }
  }
  function set(id) { io.set(id); apply(id); }
  window.Skins = { init: init, set: set, apply: apply, current: function () { return cur; }, pickerHTML: pickerHTML, ids: ORDER.slice(), data: DATA, label: label };
})();
