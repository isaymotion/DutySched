"""Duty grid test (1.8.0+): defaults, warnings, assigning, rules editor, tally. Made-up names only.
Usage: python3 qa/grid_test.py /path/to/checkout    Pass = every line ok, FAILED [], ERRORS []."""
import subprocess, sys, os, json, time
from playwright.sync_api import sync_playwright
APP = os.path.abspath(sys.argv[1]); OUT = os.environ.get('QA_OUT', '/tmp/qa'); os.makedirs(OUT, exist_ok=True); URL = 'http://localhost:8767'; errs = []; fails = []
def ok(n, c, x=''): print(('ok   ' if c else 'FAIL ') + n, x); c or fails.append(n)
def R(i, n, y, **k): return dict(dict(id=i, name=n, short='', email='', year=y, activeFrom='', activeUntil='', chiefFrom='', chiefUntil='', note=''), **k)
ROS = [R('a', 'Test Alpha', 1), R('b', 'Test Bravo', 2), R('c', 'Test Charlie', 3), R('d', 'Test Delta', 2, activeFrom='2027-01-15'), R('x', 'Test Chief', 3, chiefFrom='2027-01-01')]
UN = [{'id': 'u1', 'rid': 'c', 'from': '2027-01-08', 'to': '2027-01-10', 'kind': 'conference', 'note': ''}]
OLD = {'confirmed': '', 'minGap': 2, 'maxNights': 0, 'slots': [{'id': 's-' + p.lower(), 'post': p, 'type': 'night', 'start': '17:00', 'end': '08:00', 'need': 1, 'needOff': 1, 'years': [1, 2, 3]} for p in ['MW', 'FW', 'GND', 'ACIU1', 'ACIU2', 'ER', 'OPU']]}
DUTY = {'2026-12': {'a': {'s-mw|2026-12-31': ['a']}, 'pub': None}}
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8767', '-d', APP], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
try:
  with sync_playwright() as p:
    b = p.chromium.launch()
    def dev(w, h):
        c = b.new_context(viewport={'width': w, 'height': h}, service_workers='block'); c.add_init_script("if(!localStorage.getItem('duty:v1:roster')){" + ''.join("localStorage.setItem('duty:v1:%s',%s);" % (k, json.dumps(json.dumps(v))) for k, v in {'roster': ROS, 'unavail': UN, 'duty': DUTY, 'rules': OLD}.items()) + "}")
        g = c.new_page(); g.on('pageerror', lambda e: errs.append(str(e))); g.on('dialog', lambda d: d.accept()); g.goto(URL + '/#/month/2027-01'); g.wait_for_timeout(500); return g
    def tap(g, key): g.locator('[data-duty="%s"]:visible' % key).first.click(); g.wait_for_timeout(150)
    def row(g, who): return g.locator('.ddlg [data-who="%s"]' % who)
    def done(g): g.locator('.ddlg [data-close]').click(); g.wait_for_timeout(150)
    def get(g, k): return json.loads(g.evaluate("localStorage.getItem('duty:v1:%s')" % k) or 'null')
    def put(g, *cells):
        for key, who in cells: tap(g, key); row(g, who).click(); done(g)
    for name, g in (('desk', dev(1280, 900)), ('phone', dev(390, 844))):
        ok(name + ' 7 rows x 31 days, none filled', '0 of 217' in g.inner_text('.dstat')); ok(name + ' says rules are unconfirmed', 'not confirmed' in g.inner_text('main')); ok(name + ' old saved rules get the default posts', g.locator('.dpost').count() == 14)
        tap(g, 's-mw|2027-01-01'); ok(name + ' chief is not offered, nor someone not yet in the program', row(g, 'x').count() == 0 and row(g, 'd').count() == 0)
        ok(name + ' 31 Dec counts: back-to-back across the year', 'Back-to-back' in row(g, 'a').inner_text()); first = g.locator('.ddlg [data-who]').first.get_attribute('data-who'); ok(name + ' best choice first', first in 'bc', first)
        row(g, 'b').click(); ok(name + ' stays open, ticked', row(g, 'b').get_attribute('aria-pressed') == 'true'); g.screenshot(path=OUT + '/grid-sheet-%s.png' % name); done(g)
        ok(name + ' saved and shown', get(g, 'duty')['2027-01']['a'] == {'s-mw|2027-01-01': ['b']} and '1 of 217' in g.inner_text('.dstat'))
        tap(g, 's-fw|2027-01-01'); ok(name + ' same-day double warned', 'Already has MW' in row(g, 'b').inner_text()); done(g)
        tap(g, 's-mw|2027-01-03'); ok(name + ' gap of 1 warned', 'Only 1 free night' in row(g, 'b').inner_text()); done(g)
        tap(g, 's-mw|2027-01-04'); ok(name + ' gap of 2 is fine', row(g, 'b').locator('.dw').count() == 0); done(g)
        tap(g, 's-mw|2027-01-07'); ok(name + ' overnight before leave warned', 'away the next day' in row(g, 'c').inner_text()); done(g)
        put(g, ('s-mw|2027-01-09', 'c')); ok(name + ' leave warned, not blocked', '1 warning' in g.inner_text('.dstat') and g.locator('.dn.is-warn:visible').count() == 1)
        t = [r.split('\t') for r in g.inner_text('.dtally').split('\n')]; ok(name + ' tally', any('Bravo' in ' '.join(r) and r[-4:] == ['1', '0', '1', '0'] for r in t) and any('Charlie' in ' '.join(r) and r[-4:] == ['1', '1', '0', '0'] for r in t), t[1:4])
        g.locator('#dissues summary').click(); g.locator('#dissues .item').click(); g.wait_for_timeout(150); row(g, 'c').click(); done(g); ok(name + ' fixed from the warning list', '0 warnings' in g.inner_text('.dstat'))
        g.screenshot(path=OUT + '/grid-%s.png' % name, full_page=False)
        g.goto(URL + '/#/rules'); g.wait_for_timeout(300); g.screenshot(path=OUT + '/rules-%s.png' % name)
        s = g.locator('[data-slot="s-fw"]'); s.locator('[name=y1]').uncheck(); s.locator('[name=need]').fill('2'); g.locator('[name=minGap]').fill('3'); g.locator('[name=maxNights]').fill('1'); g.locator('[data-slot="s-mw"] [data-slotdel]').click(); g.locator('#d-add').click(); g.locator('[data-slot]').last.locator('[name=type]').select_option('day'); g.locator('[data-confirm]').click(); g.wait_for_timeout(300)
        r = get(g, 'rules'); ok(name + ' rules saved and confirmed', r['confirmed'] and r['minGap'] == 3 and len(r['slots']) == 7 and [x for x in r['slots'] if x['id'] == 's-fw'][0]['years'] == [2, 3] and 'Saved' in g.inner_text('#d-rstatus'))
        ok(name + ' removed row clears its duties', not any(k.startswith('s-mw') for m in get(g, 'duty').values() for k in m['a']))
        g.goto(URL + '/#/month/2027-01'); g.wait_for_timeout(300); tap(g, 's-fw|2027-01-05'); ok(name + ' year level warned', 'first year is not set' in row(g, 'a').inner_text()); row(g, 'b').click(); done(g)
        tap(g, 's-gnd|2027-01-20'); ok(name + ' monthly limit warned', 'limit: 1' in row(g, 'b').inner_text()); g.go_back(); g.wait_for_timeout(300); ok(name + ' back closes the sheet', g.locator('.ddlg').count() == 0)
        g.goto(URL + '/#/'); g.wait_for_timeout(300); ok(name + ' home shows progress', 'duties filled' in g.inner_text('.checklist')); ok(name + ' no sideways scroll', not g.evaluate('document.documentElement.scrollWidth>innerWidth'))
    b.close()
finally: srv.terminate()
print('FAILED', fails); print('ERRORS', errs); sys.exit(1 if fails or errs else 0)
